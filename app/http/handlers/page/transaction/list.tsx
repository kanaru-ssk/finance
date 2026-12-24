import { z } from "zod";
import { monthEnd, today, toMonth } from "../../../../lib/date.ts";
import { idSchema, monthSchema, optionalQuery } from "../../../../lib/schemas.ts";
import { listTransactions } from "../../../../models/transaction/repository.ts";
import { defineHandler } from "../../../factory.ts";
import { TransactionsPage } from "../../../views/pages/transactions.tsx";
import { loadMasters } from "./shared.tsx";

const listQuery = z.object({
  month: optionalQuery(monthSchema),
  account_id: optionalQuery(idSchema),
  category_id: optionalQuery(idSchema),
});

/** GET /transactions */
export const transactionsHandler = defineHandler({ query: listQuery })(async (c, { query }) => {
  const month = query.month ?? toMonth(today());
  const { account_id: accountId, category_id: categoryId } = query;
  const [{ accounts, categories }, rows] = await Promise.all([
    loadMasters(c),
    listTransactions(c.env.DB, c.var.user.id, {
      from: `${month}-01`,
      to: monthEnd(month),
      accountId,
      categoryId,
    }),
  ]);
  return (
    <TransactionsPage
      month={month}
      rows={rows}
      accounts={accounts}
      categories={categories}
      accountId={accountId}
      categoryId={categoryId}
    />
  );
});
