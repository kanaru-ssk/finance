import { Hono } from "hono";
import { auth, type User } from "./auth.ts";

const app = new Hono<{ Bindings: Env; Variables: { user: User } }>();

app.use(auth);

app.get("/", (c) => {
  return c.json({ user: c.var.user });
});

export default app;
