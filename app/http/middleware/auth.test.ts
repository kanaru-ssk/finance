import { env } from "cloudflare:workers";
import { describe, expect, it } from "vite-plus/test";
import { count, request } from "../../testing/request.ts";

async function userIds(): Promise<{ id: number; email: string }[]> {
  const { results } = await env.DB.prepare("SELECT id, email FROM users ORDER BY id").all<{
    id: number;
    email: string;
  }>();
  return results;
}

describe("auth", () => {
  it("Access を通過していなければ 403", async () => {
    const res = await request("/", { email: null });
    expect(res.status).toBe(403);
  });

  it("メールアドレスが無ければ 403", async () => {
    const res = await request("/", { identity: {} });
    expect(res.status).toBe(403);
  });

  it("初回はユーザーを作成し、2 回目以降は同じユーザーを使う", async () => {
    expect((await request("/", { email: "alice@example.com" })).status).toBe(200);
    expect((await request("/", { email: "alice@example.com" })).status).toBe(200);
    expect(await userIds()).toEqual([{ id: expect.any(Number), email: "alice@example.com" }]);
  });

  it("メールアドレスの大文字・小文字が違っても同じユーザーになる", async () => {
    await request("/", { email: "carol@example.com" });
    await request("/", { email: "Carol@Example.COM" });
    expect(await count("SELECT count(*) AS n FROM users WHERE email = 'carol@example.com'")).toBe(
      1,
    );
    expect(await count("SELECT count(*) AS n FROM users WHERE email <> lower(email)")).toBe(0);
  });

  it("メールアドレスが異なれば別のユーザーになる", async () => {
    await request("/", { email: "alice@example.com" });
    await request("/", { email: "bob@example.com" });
    const users = await userIds();
    const alice = users.find((u) => u.email === "alice@example.com");
    const bob = users.find((u) => u.email === "bob@example.com");
    expect(alice).toBeDefined();
    expect(bob).toBeDefined();
    expect(alice!.id).not.toBe(bob!.id);
  });

  it("別のオリジンからの POST は拒否する", async () => {
    const res = await request("/accounts", {
      form: { name: "銀行" },
      headers: { Origin: "https://evil.example.com" },
    });
    expect(res.status).toBe(403);
    expect(await count("SELECT count(*) AS n FROM accounts")).toBe(0);
  });
});
