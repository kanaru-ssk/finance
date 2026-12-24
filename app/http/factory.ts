import type { Context } from "hono";
import { createFactory } from "hono/factory";
import type { User } from "../models/user/user.ts";

export type AppEnv = { Bindings: Env; Variables: { user: User } };

export type AppContext = Context<AppEnv>;

export const { defineHandler, defineMiddleware } = createFactory<AppEnv>();
