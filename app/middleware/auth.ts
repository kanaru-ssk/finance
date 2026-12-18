import { HTTPException } from "hono/http-exception";
import { defineMiddleware } from "../factory.ts";

export type User = { id: number; email: string };

// ctx.access は Access の JWT をランタイムが検証したリクエストにだけ付く
export const auth = defineMiddleware(async (c, next) => {
  const access = c.executionCtx.access;
  if (!access) {
    throw new HTTPException(403);
  }

  const identity = await access.getIdentity();
  const email = identity?.email?.toLowerCase();
  if (!email) {
    throw new HTTPException(403);
  }

  const user = await findOrCreateUser(c.env.DB, email);
  c.set("user", user);
  await next();
});

async function findOrCreateUser(db: D1Database, email: string): Promise<User> {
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
