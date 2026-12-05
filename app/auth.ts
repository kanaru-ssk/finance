import { createMiddleware } from "hono/factory";

export type User = { id: number; email: string };

// ctx.access は Access の JWT をランタイムが検証したリクエストにだけ付く
export const auth = createMiddleware<{ Bindings: Env; Variables: { user: User } }>(
  async (c, next) => {
    // Hono の型には access が無い
    const access = (c.executionCtx as ExecutionContext).access;
    if (!access) {
      return c.text("Forbidden", 403);
    }

    const identity = await access.getIdentity();
    // IdP によって大文字・小文字が変わるため
    const email = identity?.email?.toLowerCase();
    if (!email) {
      return c.text("Forbidden", 403);
    }

    const user = await findOrCreateUser(c.env.DB, email);
    c.set("user", user);
    await next();
  },
);

async function findOrCreateUser(db: D1Database, email: string): Promise<User> {
  const found = await db
    .prepare("SELECT id, email FROM users WHERE email = ?")
    .bind(email)
    .first<User>();
  if (found) {
    return found;
  }

  // 同時に作成されても既存行を返すため DO UPDATE にする（DO NOTHING だと RETURNING が空になる）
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
