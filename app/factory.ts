import { createFactory } from "hono/factory";
import type { Context } from "hono";
import type { User } from "./middleware/auth.ts";

export const { defineHandler, defineMiddleware } = createFactory<AppEnv>();

export type AppEnv = { Bindings: Env; Variables: { user: User } };

export type AppContext = Context<AppEnv>;
