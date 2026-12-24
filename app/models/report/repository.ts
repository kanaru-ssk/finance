export type MonthlyFlow = { month: string; income: number; expense: number };
export type CategoryMonthly = {
  category_id: number;
  category_name: string;
  month: string;
  amount: number;
};

/** 月ごとの収入・支出 (振替は含めない)。expense は負の値 */
export async function monthlyFlows(
  db: D1Database,
  userId: number,
  from: string,
  to: string,
): Promise<MonthlyFlow[]> {
  const { results } = await db
    .prepare(
      `SELECT substr(date, 1, 7) AS month,
              coalesce(sum(CASE WHEN amount > 0 THEN amount END), 0) AS income,
              coalesce(sum(CASE WHEN amount < 0 THEN amount END), 0) AS expense
       FROM transactions
       WHERE user_id = ? AND category_id IS NOT NULL AND date BETWEEN ? AND ?
       GROUP BY month ORDER BY month`,
    )
    .bind(userId, from, to)
    .all<MonthlyFlow>();
  return results;
}

export async function categoryMonthly(
  db: D1Database,
  userId: number,
  from: string,
  to: string,
): Promise<CategoryMonthly[]> {
  const { results } = await db
    .prepare(
      `SELECT t.category_id, c.name AS category_name, substr(t.date, 1, 7) AS month,
              sum(t.amount) AS amount
       FROM transactions t JOIN categories c ON c.id = t.category_id
       WHERE t.user_id = ? AND t.date BETWEEN ? AND ?
       GROUP BY t.category_id, month
       ORDER BY t.category_id, month`,
    )
    .bind(userId, from, to)
    .all<CategoryMonthly>();
  return results;
}

/** データのある最初の日付 (取引・残高記録) */
export async function firstDate(db: D1Database, userId: number): Promise<string | null> {
  const row = await db
    .prepare(
      `SELECT min(date) AS date FROM (
         SELECT min(date) AS date FROM transactions WHERE user_id = ?1
         UNION ALL
         SELECT min(date) FROM balance_snapshots WHERE user_id = ?1
       )`,
    )
    .bind(userId)
    .first<{ date: string | null }>();
  return row?.date ?? null;
}
