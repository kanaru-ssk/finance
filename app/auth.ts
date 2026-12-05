import { createMiddleware } from "hono/factory";

export type User = { id: number; email: string };

// Cloudflare Access の認証を通過したリクエストだけを通し、users の行を c.var.user に入れる。
// Access の JWT はランタイムが検証済みで、通過したリクエストにだけ ctx.access が付く。
export const auth = createMiddleware<{ Bindings: Env; Variables: { user: User } }>(
  async (c, next) => {
    // Hono の ExecutionContext 型には access が無いので Workers の型として読む
    const access = (c.executionCtx as ExecutionContext).access;
    if (!access) {
      return c.text("Forbidden", 403);
    }

    const identity = await access.getIdentity();
    // IdP によって大文字・小文字の表記が変わることがあるため、小文字に揃えて扱う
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

  // 同時リクエストで先に作られていた場合も既存行を返すため、値を変えない UPDATE にしている。
  // DO NOTHING だと衝突時に RETURNING が何も返さない。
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
