import { HTTPException } from "hono/http-exception";
import { findOrCreateUser } from "../../models/user/repository.ts";
import { defineMiddleware } from "../factory.ts";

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
