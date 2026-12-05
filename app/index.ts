import { Hono } from "hono";

const app = new Hono<{ Bindings: Env }>();

app.get("/", async (c) => {
  const stmt = c.env.DB.prepare("SELECT count(*) AS users FROM users");
  const users = await stmt.first<number>("users");
  return c.json({ db: "ok", users });
});

export default app;
