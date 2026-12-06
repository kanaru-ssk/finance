import { balancesAt } from "../lib/balance.ts";
import { monthEnd, monthRange, today as todayJst, toMonth } from "../lib/date.ts";
import { loadBalanceSources } from "../repositories/balance-snapshots.ts";
import { type Master, listMasters } from "../repositories/masters.ts";
import { firstDate } from "../repositories/reports.ts";

export type AssetTrend = {
  accounts: Master[];
  /** 各月末 (当月は今日) 時点 */
  points: { month: string; date: string; balances: number[]; total: number }[];
};

/** データのある最初の月から今月までの、月末時点の口座別残高 */
export async function assetTrend(
  db: D1Database,
  userId: number,
  today: string = todayJst(),
): Promise<AssetTrend> {
  const [accounts, sources, first] = await Promise.all([
    listMasters(db, "accounts", userId),
    loadBalanceSources(db, userId),
    firstDate(db, userId),
  ]);
  const months = monthRange(toMonth(first && first < today ? first : today), toMonth(today));
  const dates = months.map((m) => {
    const end = monthEnd(m);
    return end < today ? end : today;
  });
  const balances = balancesAt(
    accounts.map((a) => a.id),
    sources.dailyTotals,
    sources.snapshots,
    dates,
  );
  return {
    accounts,
    points: months.map((month, i) => {
      const row = accounts.map((a) => balances.get(a.id)![i]!);
      return {
        month,
        date: dates[i]!,
        balances: row,
        total: row.reduce((sum, b) => sum + b, 0),
      };
    }),
  };
}

/** ある日の日末残高 */
export async function balancesOn(
  db: D1Database,
  userId: number,
  date: string,
): Promise<{ accounts: Master[]; balances: Map<number, number> }> {
  const [accounts, sources] = await Promise.all([
    listMasters(db, "accounts", userId),
    loadBalanceSources(db, userId),
  ]);
  const result = balancesAt(
    accounts.map((a) => a.id),
    sources.dailyTotals,
    sources.snapshots,
    [date],
  );
  return {
    accounts,
    balances: new Map(accounts.map((a) => [a.id, result.get(a.id)![0]!])),
  };
}
