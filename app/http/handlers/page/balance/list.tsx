import { addDays, today as todayJst } from "../../../../lib/date.ts";
import { balancesAt, balanceTable } from "../../../../models/balance/balance.ts";
import { loadBalanceSources } from "../../../../models/balance/repository.ts";
import { listMasters } from "../../../../models/master/repository.ts";
import { defineHandler } from "../../../factory.ts";
import { BalancesPage } from "../../../views/pages/balances.tsx";

/** GET /balances (口座 × 日付の残高の表。今日・昨日の列は記録と取引から計算する) */
export const balancesHandler = defineHandler(async (c) => {
  const db = c.env.DB;
  const userId = c.var.user.id;
  const today = todayJst();
  const [accounts, { dailyTotals, snapshots }] = await Promise.all([
    listMasters(db, "accounts", userId),
    loadBalanceSources(db, userId),
  ]);
  const dates = [addDays(today, -1), today];
  const balances = balancesAt(
    accounts.map((a) => a.id),
    dailyTotals,
    snapshots,
    dates,
  );
  return (
    <BalancesPage today={today} table={balanceTable(accounts, snapshots, { dates, balances })} />
  );
});
