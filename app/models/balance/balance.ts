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

export type BalanceCell = {
  balance: number;
  /**
   * recorded: その日の記録 / carried: 記録がなく直前の記録を引き継いだ /
   * computed: 記録がなく、記録と取引から計算した (今日・昨日の列)
   */
  kind: "recorded" | "carried" | "computed";
  /** その日の記録の ID (kind が recorded のとき) */
  id?: number;
};

export type BalanceTable<A> = {
  /** 記録のある日付と計算する日付 (古い順) */
  dates: string[];
  /** 口座ごとに、dates と同じ順のセル。最初の記録より前は null */
  rows: { account: A; cells: (BalanceCell | null)[] }[];
};

/**
 * 残高を口座 × 日付の表にする。
 * 記録のない日付は、computed の日付なら計算した残高、それ以外は直前の記録の残高を引き継ぐ
 *
 * @param accounts 行の順に並べた口座。記録がなく無効な口座は行にしない
 * @param computed 計算する日付と、口座ごとのその日付の残高 (balancesAt の結果)
 */
export function balanceTable<A extends { id: number; disabled_at: number | null }>(
  accounts: A[],
  snapshots: (Snapshot & { id: number })[],
  computed: { dates: string[]; balances: Map<number, number[]> },
): BalanceTable<A> {
  const dates = [...new Set([...snapshots.map((s) => s.date), ...computed.dates])].toSorted();
  const byAccount = new Map<number, Map<string, Snapshot & { id: number }>>();
  for (const s of snapshots) {
    const map = byAccount.get(s.account_id) ?? new Map();
    map.set(s.date, s);
    byAccount.set(s.account_id, map);
  }

  const rows = accounts.flatMap((account) => {
    const recorded = byAccount.get(account.id);
    if (!recorded && account.disabled_at) return [];
    let last: number | undefined;
    const cells = dates.map((date): BalanceCell | null => {
      const s = recorded?.get(date);
      if (s) {
        last = s.balance;
        return { balance: s.balance, kind: "recorded", id: s.id };
      }
      const i = computed.dates.indexOf(date);
      if (i >= 0) {
        return { balance: computed.balances.get(account.id)?.[i] ?? 0, kind: "computed" };
      }
      return last === undefined ? null : { balance: last, kind: "carried" };
    });
    return [{ account, cells }];
  });
  return { dates, rows };
}
