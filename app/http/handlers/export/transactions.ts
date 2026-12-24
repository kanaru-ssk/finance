import { defineHandler } from "../../factory.ts";
import { csvResponse, toCsv } from "../../../lib/csv.ts";
import { today } from "../../../lib/date.ts";
import { listAllTransactions } from "../../../models/transaction/repository.ts";

/** 収支: 全取引 (振替を含む) */
export const exportTransactionsHandler = defineHandler(async (c) => {
  const rows = await listAllTransactions(c.env.DB, c.var.user.id);
  const header = [
    "ID",
    "日付",
    "種別",
    "口座",
    "カテゴリ",
    "振替相手の口座",
    "振替ID",
    "金額",
    "メモ",
  ];
  const body = rows.map((r) => [
    r.id,
    r.date,
    r.transfer_id ? "振替" : r.amount > 0 ? "収入" : "支出",
    r.account_name,
    r.category_name,
    r.counter_account_name,
    r.transfer_id,
    r.amount,
    r.memo,
  ]);
  return csvResponse(`transactions-${today()}.csv`, toCsv(header, body));
});
