import { today as todayJst } from "../../../../lib/date.ts";
import { balancesAt } from "../../../../models/balance/balance.ts";
import { loadBalanceSources } from "../../../../models/balance/repository.ts";
import { listMasters } from "../../../../models/master/repository.ts";
import type { AppContext } from "../../../factory.ts";
import type { FormState } from "../../../views/components/form.tsx";
import { BalanceEditPage } from "../../../views/pages/balance-edit.tsx";

/**
 * 1つの口座・日付の残高の編集ページ。自分の口座でないか、今日以降なら null
 */
export async function renderEdit(c: AppContext, accountId: number, date: string, form?: FormState) {
  if (date >= todayJst()) return null;
  const db = c.env.DB;
  const userId = c.var.user.id;
  const [accounts, { dailyTotals, snapshots }] = await Promise.all([
    listMasters(db, "accounts", userId),
    loadBalanceSources(db, userId),
  ]);
  const account = accounts.find((a) => a.id === accountId);
  if (!account) return null;
  const record = snapshots.find((s) => s.account_id === account.id && s.date === date);
  // その日の記録を除き、直前の記録と取引から計算した残高 (記録と見比べる目安)
  const others = snapshots.filter((s) => s !== record);
  const calculated = balancesAt([account.id], dailyTotals, others, [date]).get(account.id)![0]!;
  return (
    <BalanceEditPage
      account={account}
      date={date}
      record={record}
      calculated={calculated}
      form={form ?? { values: { balance: String(record?.balance ?? calculated) } }}
    />
  );
}
