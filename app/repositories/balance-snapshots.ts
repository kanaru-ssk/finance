import type { DailyTotal, Snapshot } from "../lib/balance.ts";
import type { SnapshotInput } from "../schemas/balance-snapshot.ts";

export type SnapshotRow = Snapshot & { id: number };

/** 同じ口座・日付の記録があれば上書きする */
export async function upsertSnapshot(
  db: D1Database,
  userId: number,
  input: SnapshotInput,
): Promise<void> {
  await db
    .prepare(
      `INSERT INTO balance_snapshots (user_id, account_id, date, balance) VALUES (?, ?, ?, ?)
       ON CONFLICT (account_id, date) DO UPDATE SET balance = excluded.balance, updated_at = unixepoch()`,
    )
    .bind(userId, input.account_id, input.date, input.balance)
    .run();
}

export async function deleteSnapshot(db: D1Database, userId: number, id: number): Promise<void> {
  await db
    .prepare("DELETE FROM balance_snapshots WHERE id = ? AND user_id = ?")
    .bind(id, userId)
    .run();
}

/** 残高計算の材料: 口座・日ごとの取引合計と、全スナップショット */
export async function loadBalanceSources(
  db: D1Database,
  userId: number,
): Promise<{ dailyTotals: DailyTotal[]; snapshots: SnapshotRow[] }> {
  const [totals, snapshots] = await db.batch<DailyTotal | SnapshotRow>([
    db
      .prepare(
        `SELECT account_id, date, sum(amount) AS amount FROM transactions
         WHERE user_id = ? GROUP BY account_id, date`,
      )
      .bind(userId),
    db
      .prepare("SELECT id, account_id, date, balance FROM balance_snapshots WHERE user_id = ?")
      .bind(userId),
  ]);
  return {
    dailyTotals: totals!.results as DailyTotal[],
    snapshots: snapshots!.results as SnapshotRow[],
  };
}
