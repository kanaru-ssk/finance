/** 口座とカテゴリは同じ形のテーブルなので、まとめて扱う */
export type MasterTable = "accounts" | "categories";

export type Master = {
  id: number;
  name: string;
  disabled_at: number | null;
};

export async function listMasters(
  db: D1Database,
  table: MasterTable,
  userId: number,
): Promise<Master[]> {
  const { results } = await db
    .prepare(
      `SELECT id, name, disabled_at FROM ${table}
       WHERE user_id = ?
       ORDER BY disabled_at IS NOT NULL, id`,
    )
    .bind(userId)
    .all<Master>();
  return results;
}

export async function findMaster(
  db: D1Database,
  table: MasterTable,
  userId: number,
  id: number,
): Promise<Master | null> {
  return db
    .prepare(`SELECT id, name, disabled_at FROM ${table} WHERE id = ? AND user_id = ?`)
    .bind(id, userId)
    .first<Master>();
}

export async function existsMasterName(
  db: D1Database,
  table: MasterTable,
  userId: number,
  name: string,
  exceptId?: number,
): Promise<boolean> {
  const row = await db
    .prepare(`SELECT 1 FROM ${table} WHERE user_id = ? AND name = ? AND id IS NOT ?`)
    .bind(userId, name, exceptId ?? null)
    .first();
  return row !== null;
}

export async function createMaster(
  db: D1Database,
  table: MasterTable,
  userId: number,
  name: string,
): Promise<void> {
  await db.prepare(`INSERT INTO ${table} (user_id, name) VALUES (?, ?)`).bind(userId, name).run();
}

export async function renameMaster(
  db: D1Database,
  table: MasterTable,
  userId: number,
  id: number,
  name: string,
): Promise<void> {
  await db
    .prepare(`UPDATE ${table} SET name = ?, updated_at = unixepoch() WHERE id = ? AND user_id = ?`)
    .bind(name, id, userId)
    .run();
}

export async function setMasterDisabled(
  db: D1Database,
  table: MasterTable,
  userId: number,
  id: number,
  disabled: boolean,
): Promise<void> {
  await db
    .prepare(
      `UPDATE ${table}
       SET disabled_at = ${disabled ? "unixepoch()" : "NULL"}, updated_at = unixepoch()
       WHERE id = ? AND user_id = ?`,
    )
    .bind(id, userId)
    .run();
}
