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
