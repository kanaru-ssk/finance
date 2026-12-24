import type { User } from "./user.ts";

export async function findOrCreateUser(db: D1Database, email: string): Promise<User> {
  const found = await db
    .prepare("SELECT id, email FROM users WHERE email = ?")
    .bind(email)
    .first<User>();
  if (found) {
    return found;
  }

  const created = await db
    .prepare(
      "INSERT INTO users (email) VALUES (?) ON CONFLICT (email) DO UPDATE SET email = excluded.email RETURNING id, email",
    )
    .bind(email)
    .first<User>();
  if (!created) {
    throw new Error("failed to create user");
  }
  return created;
}
