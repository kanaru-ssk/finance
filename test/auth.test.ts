import { createExecutionContext } from "cloudflare:test";
import { env } from "cloudflare:workers";
import { describe, expect, it } from "vitest";
import app from "../app/index.ts";

// Access を通過したリクエストを再現するため、ctx.access を差し込んで Worker を呼ぶ
function request(identity?: CloudflareAccessIdentity): Promise<Response> {
  const ctx = createExecutionContext();
  if (identity) {
    const access: CloudflareAccessContext = {
      aud: "test",
      getIdentity: async () => identity,
    };
    Object.defineProperty(ctx, "access", { value: access });
  }
  return Promise.resolve(app.fetch(new Request("http://localhost/"), env, ctx));
}

describe("auth", () => {
  it("Access を通過していなければ 403", async () => {
    const res = await request();
    expect(res.status).toBe(403);
  });

  it("メールアドレスが無ければ 403", async () => {
    const res = await request({});
    expect(res.status).toBe(403);
  });

  it("初回はユーザーを作成し、2 回目以降は同じユーザーを返す", async () => {
    const first = await request({ email: "alice@example.com" });
    expect(first.status).toBe(200);
    const { user } = await first.json<{ user: { id: number; email: string } }>();
    expect(user.email).toBe("alice@example.com");

    const second = await request({ email: "alice@example.com" });
    expect(await second.json()).toEqual({ user });

    const { count } = (await env.DB.prepare("SELECT count(*) AS count FROM users").first<{
      count: number;
    }>())!;
    expect(count).toBe(1);
  });

  it("メールアドレスの大文字・小文字が違っても同じユーザーになる", async () => {
    const lower = await request({ email: "carol@example.com" });
    const mixed = await request({ email: "Carol@Example.COM" });
    const { user } = await lower.json<{ user: { id: number; email: string } }>();
    expect(user.email).toBe("carol@example.com");
    expect(await mixed.json()).toEqual({ user });
  });

  it("メールアドレスが異なれば別のユーザーになる", async () => {
    const alice = await request({ email: "alice@example.com" });
    const bob = await request({ email: "bob@example.com" });
    const a = await alice.json<{ user: { id: number } }>();
    const b = await bob.json<{ user: { id: number } }>();
    expect(a.user.id).not.toBe(b.user.id);
  });
});
