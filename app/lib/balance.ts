export type DailyTotal = { account_id: number; date: string; amount: number };
export type Snapshot = { account_id: number; date: string; balance: number };

type Event = { date: string; kind: "tx" | "snapshot"; value: number };

/**
 * 各基準日の日末残高を口座ごとに求める。
 * 基準日以前で最新のスナップショットを起点に、それより後の取引を積み上げる。
 * スナップショットはその日の取引を反映済みなので、同じ日の取引より優先する。
 *
 * @param dates 昇順の基準日 (YYYY-MM-DD)
 * @returns account_id → dates と同じ順の残高
 */
export function balancesAt(
  accountIds: number[],
  dailyTotals: DailyTotal[],
  snapshots: Snapshot[],
  dates: string[],
): Map<number, number[]> {
  const events = new Map<number, Event[]>(accountIds.map((id) => [id, []]));
  for (const t of dailyTotals) {
    events.get(t.account_id)?.push({ date: t.date, kind: "tx", value: t.amount });
  }
  for (const s of snapshots) {
    events.get(s.account_id)?.push({ date: s.date, kind: "snapshot", value: s.balance });
  }

  const result = new Map<number, number[]>();
  for (const [accountId, list] of events) {
    // 同じ日なら取引 → スナップショットの順に処理して、スナップショットで上書きする
    list.sort((a, b) =>
      a.date === b.date ? (a.kind === "tx" ? -1 : 1) : a.date < b.date ? -1 : 1,
    );
    const balances: number[] = [];
    let balance = 0;
    let i = 0;
    for (const date of dates) {
      while (i < list.length && list[i]!.date <= date) {
        const e = list[i]!;
        balance = e.kind === "tx" ? balance + e.value : e.value;
        i++;
      }
      balances.push(balance);
    }
    result.set(accountId, balances);
  }
  return result;
}

export type SnapshotCell = {
  balance: number;
  /** その日の記録の ID。記録がなく直前の記録を引き継いだセルは undefined */
  id?: number;
};

export type SnapshotHistory<A> = {
  /** 記録のある日付 (新しい順) */
  dates: string[];
  /** 記録のある口座ごとに、dates と同じ順のセル。最初の記録より前は null */
  rows: { account: A; cells: (SnapshotCell | null)[] }[];
};

/**
 * 残高の記録を口座 × 日付の表にする。記録のない日付は、その口座の直前の記録の残高を引き継ぐ
 *
 * @param accounts 行の順に並べた口座 (記録のない口座は行にしない)
 */
export function snapshotHistory<A extends { id: number }>(
  accounts: A[],
  snapshots: (Snapshot & { id: number })[],
): SnapshotHistory<A> {
  const ascending = [...new Set(snapshots.map((s) => s.date))].toSorted();
  const byAccount = new Map<number, Map<string, Snapshot & { id: number }>>();
  for (const s of snapshots) {
    const map = byAccount.get(s.account_id) ?? new Map();
    map.set(s.date, s);
    byAccount.set(s.account_id, map);
  }

  const rows = accounts.flatMap((account) => {
    const recorded = byAccount.get(account.id);
    if (!recorded) return [];
    let last: SnapshotCell | null = null;
    const cells = ascending.map((date) => {
      const s = recorded.get(date);
      if (s) {
        last = { balance: s.balance };
        return { balance: s.balance, id: s.id };
      }
      return last;
    });
    return [{ account, cells: cells.toReversed() }];
  });
  return { dates: ascending.toReversed(), rows };
}

/** 口座ごとに、date 以前で最新の記録の残高 */
export function latestSnapshots(snapshots: Snapshot[], date: string): Map<number, number> {
  const latest = new Map<number, Snapshot>();
  for (const s of snapshots) {
    if (s.date > date) continue;
    const current = latest.get(s.account_id);
    if (!current || current.date < s.date) latest.set(s.account_id, s);
  }
  return new Map([...latest].map(([id, s]) => [id, s.balance]));
}
