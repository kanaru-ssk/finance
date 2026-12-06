import type { User } from "./middleware/auth.ts";

export type AppEnv = { Bindings: Env; Variables: { user: User } };
