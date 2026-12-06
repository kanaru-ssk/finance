import { createExecutionContext } from "cloudflare:test";
import { env } from "cloudflare:workers";
import app from "../app/index.tsx";

type Options = {
  /** 省略すると alice@example.com、null なら Access を通過していない */
  email?: string | null;
  identity?: CloudflareAccessIdentity;
  method?: string;
  form?: Record<string, string>;
  headers?: Record<string, string>;
};

// Access を通過したリクエストを ctx.access の差し込みで再現する
export async function request(path: string, options: Options = {}): Promise<Response> {
  const ctx = createExecutionContext();
  const identity =
    options.identity ??
    (options.email === null ? undefined : { email: options.email ?? "alice@example.com" });
  if (identity) {
    const access: CloudflareAccessContext = { aud: "test", getIdentity: async () => identity };
    Object.defineProperty(ctx, "access", { value: access });
  }
  const headers: Record<string, string> = { ...options.headers };
  let body: URLSearchParams | undefined;
  if (options.form) {
    body = new URLSearchParams(options.form);
    headers.Origin ??= "http://localhost";
  }
  const method = options.method ?? (options.form ? "POST" : "GET");
  return app.fetch(new Request(`http://localhost${path}`, { method, headers, body }), env, ctx);
}

export function post(path: string, form: Record<string, string> = {}, email?: string) {
  return request(path, { form, email });
}

export async function count(sql: string, ...params: unknown[]): Promise<number> {
  const row = await env.DB.prepare(sql)
    .bind(...params)
    .first<{ n: number }>();
  return row!.n;
}

/** 名前から ID を引く */
export async function idOf(table: "accounts" | "categories", name: string): Promise<number> {
  const row = await env.DB.prepare(`SELECT id FROM ${table} WHERE name = ?`)
    .bind(name)
    .first<{ id: number }>();
  return row!.id;
}
