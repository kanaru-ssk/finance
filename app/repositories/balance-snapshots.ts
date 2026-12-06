import type { DailyTotal, Snapshot } from "../lib/balance.ts";
import type { SnapshotInput } from "../schemas/balance-snapshot.ts";

export type SnapshotRow = Snapshot & { id: number; account_name: string };

export async function listSnapshots(
  db: D1Database,
  userId: number,
  accountId?: number,
): Promise<SnapshotRow[]> {
  const { results } = await db
    .prepare(
      `SELECT s.id, s.account_id, a.name AS account_name, s.date, s.balance
       FROM balance_snapshots s
       JOIN accounts a ON a.id = s.account_id
       WHERE s.user_id = ?1 AND (?2 IS NULL OR s.account_id = ?2)
       ORDER BY s.date DESC, s.account_id`,
    )
    .bind(userId, accountId ?? null)
    .all<SnapshotRow>();
  return results;
}

/** 同じ口座・日付の記録があれば上書きする */
export async function upsertSnapshots(
  db: D1Database,
  userId: number,
  input: SnapshotInput,
): Promise<void> {
  const upsert = db.prepare(
    `INSERT INTO balance_snapshots (user_id, account_id, date, balance) VALUES (?, ?, ?, ?)
     ON CONFLICT (account_id, date) DO UPDATE SET balance = excluded.balance, updated_at = unixepoch()`,
  );
  await db.batch(
    input.entries.map((e) => upsert.bind(userId, e.account_id, input.date, e.balance)),
  );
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
): Promise<{ dailyTotals: DailyTotal[]; snapshots: Snapshot[] }> {
  const [totals, snapshots] = await db.batch<DailyTotal | Snapshot>([
    db
      .prepare(
        `SELECT account_id, date, sum(amount) AS amount FROM transactions
         WHERE user_id = ? GROUP BY account_id, date`,
      )
      .bind(userId),
    db
      .prepare("SELECT account_id, date, balance FROM balance_snapshots WHERE user_id = ?")
      .bind(userId),
  ]);
  return {
    dailyTotals: totals!.results as DailyTotal[],
    snapshots: snapshots!.results as Snapshot[],
  };
}
