import type { TransactionInput, TransferInput } from "../schemas/transaction.ts";

export type TransactionRow = {
  id: number;
  account_id: number;
  account_name: string;
  category_id: number | null;
  category_name: string | null;
  transfer_id: string | null;
  /** 振替の相手側の口座 */
  counter_account_id: number | null;
  counter_account_name: string | null;
  date: string;
  amount: number;
  memo: string | null;
};

const SELECT_ROWS = `
  SELECT t.id, t.account_id, a.name AS account_name,
         t.category_id, c.name AS category_name, t.transfer_id,
         o.account_id AS counter_account_id, oa.name AS counter_account_name,
         t.date, t.amount, t.memo
  FROM transactions t
  JOIN accounts a ON a.id = t.account_id
  LEFT JOIN categories c ON c.id = t.category_id
  LEFT JOIN transactions o ON o.transfer_id = t.transfer_id AND o.id <> t.id
  LEFT JOIN accounts oa ON oa.id = o.account_id`;

export type TransactionFilter = {
  from: string;
  to: string;
  accountId?: number;
  categoryId?: number;
  limit?: number;
};

export async function listTransactions(
  db: D1Database,
  userId: number,
  filter: TransactionFilter,
): Promise<TransactionRow[]> {
  const conditions = ["t.user_id = ?", "t.date BETWEEN ? AND ?"];
  const params: (string | number)[] = [userId, filter.from, filter.to];
  if (filter.accountId !== undefined) {
    conditions.push("t.account_id = ?");
    params.push(filter.accountId);
  }
  if (filter.categoryId !== undefined) {
    conditions.push("t.category_id = ?");
    params.push(filter.categoryId);
  }
  const { results } = await db
    .prepare(
      `${SELECT_ROWS} WHERE ${conditions.join(" AND ")} ORDER BY t.date DESC, t.id DESC LIMIT ?`,
    )
    .bind(...params, filter.limit ?? -1)
    .all<TransactionRow>();
  return results;
}

export async function listAllTransactions(
  db: D1Database,
  userId: number,
): Promise<TransactionRow[]> {
  const { results } = await db
    .prepare(`${SELECT_ROWS} WHERE t.user_id = ? ORDER BY t.date, t.id`)
    .bind(userId)
    .all<TransactionRow>();
  return results;
}

export async function findTransaction(
  db: D1Database,
  userId: number,
  id: number,
): Promise<TransactionRow | null> {
  return db
    .prepare(`${SELECT_ROWS} WHERE t.user_id = ? AND t.id = ?`)
    .bind(userId, id)
    .first<TransactionRow>();
}

export async function createTransaction(
  db: D1Database,
  userId: number,
  input: TransactionInput,
): Promise<void> {
  await db
    .prepare(
      `INSERT INTO transactions (user_id, account_id, category_id, date, amount, memo)
       VALUES (?, ?, ?, ?, ?, ?)`,
    )
    .bind(userId, input.account_id, input.category_id, input.date, input.amount, input.memo)
    .run();
}

export async function updateTransaction(
  db: D1Database,
  userId: number,
  id: number,
  input: TransactionInput,
): Promise<void> {
  await db
    .prepare(
      `UPDATE transactions
       SET account_id = ?, category_id = ?, date = ?, amount = ?, memo = ?, updated_at = unixepoch()
       WHERE id = ? AND user_id = ? AND category_id IS NOT NULL`,
    )
    .bind(input.account_id, input.category_id, input.date, input.amount, input.memo, id, userId)
    .run();
}

/** 振替は同じ transfer_id の 2 行 (合計 0) を batch() で同時に書き込む */
export async function createTransfer(
  db: D1Database,
  userId: number,
  input: TransferInput,
): Promise<void> {
  const transferId = crypto.randomUUID();
  const insert = db.prepare(
    `INSERT INTO transactions (user_id, account_id, transfer_id, date, amount, memo)
     VALUES (?, ?, ?, ?, ?, ?)`,
  );
  await db.batch([
    insert.bind(userId, input.from_account_id, transferId, input.date, -input.amount, input.memo),
    insert.bind(userId, input.to_account_id, transferId, input.date, input.amount, input.memo),
  ]);
}

export async function updateTransfer(
  db: D1Database,
  userId: number,
  transferId: string,
  input: TransferInput,
): Promise<void> {
  const update = db.prepare(
    `UPDATE transactions
     SET account_id = ?, date = ?, amount = ?, memo = ?, updated_at = unixepoch()
     WHERE user_id = ? AND transfer_id = ? AND (amount < 0) = ?`,
  );
  await db.batch([
    update.bind(
      input.from_account_id,
      input.date,
      -input.amount,
      input.memo,
      userId,
      transferId,
      1,
    ),
    update.bind(input.to_account_id, input.date, input.amount, input.memo, userId, transferId, 0),
  ]);
}

/** 振替なら相手側の行も一緒に削除する */
export async function deleteTransaction(
  db: D1Database,
  userId: number,
  row: Pick<TransactionRow, "id" | "transfer_id">,
): Promise<void> {
  if (row.transfer_id) {
    await db
      .prepare("DELETE FROM transactions WHERE user_id = ? AND transfer_id = ?")
      .bind(userId, row.transfer_id)
      .run();
  } else {
    await db
      .prepare("DELETE FROM transactions WHERE user_id = ? AND id = ?")
      .bind(userId, row.id)
      .run();
  }
}
