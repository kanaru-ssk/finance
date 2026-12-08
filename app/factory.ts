import { createFactory } from "hono/factory";
import type { AppEnv } from "./types.ts";

/** AppEnv (Bindings・認証済みの user) の型が付いた defineHandler・defineMiddleware */
export const { defineHandler, defineMiddleware } = createFactory<AppEnv>();
