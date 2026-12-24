import { env } from "cloudflare:workers";
import { beforeAll, describe, expect, it } from "vite-plus/test";
import { addDays, today } from "../lib/date.ts";
import { count, idOf, post, request } from "../testing/request.ts";

// このファイルのテストは順に実行され、同じ D1 を共有する
beforeAll(async () => {
  for (const name of ["銀行", "カード", "証券"]) {
    expect((await post("/accounts", { name })).status).toBe(303);
  }
  for (const name of ["給与", "食費"]) {
    expect((await post("/categories", { name })).status).toBe(303);
  }
});

describe("ページ", () => {
  it.each(["/", "/transactions", "/transactions/new", "/balances", "/?year=2025", "/settings"])(
    "%s を表示できる",
    async (path) => {
      const res = await request(path);
      expect(res.status).toBe(200);
      expect(res.headers.get("Content-Type")).toContain("text/html");
      const html = await res.text();
      expect(html.startsWith("<!DOCTYPE html>")).toBe(true);
      expect(html).not.toContain("<script");
    },
  );
});

describe("口座・カテゴリ", () => {
  it("同じ名前は登録できない", async () => {
    const res = await post("/accounts", { name: " 銀行 " });
    expect(res.status).toBe(422);
    expect(await res.text()).toContain("同じ名前がすでに登録されています");
  });

  it("空の名前は登録できない", async () => {
    const res = await post("/categories", { name: "  " });
    expect(res.status).toBe(422);
    expect(await res.text()).toContain("名前を入力してください");
  });

  it("名前を変更し、無効化・有効化できる", async () => {
    const id = await idOf("categories", "食費");
    const renamed = await post(`/categories/${id}`, { name: "食料品" });
    expect(renamed.status).toBe(303);
    expect(renamed.headers.get("Location")).toBe("/settings#categories");
    expect((await post(`/categories/${id}/disable`)).status).toBe(303);
    let row = await env.DB.prepare("SELECT name, disabled_at FROM categories WHERE id = ?")
      .bind(id)
      .first<{ name: string; disabled_at: number | null }>();
    expect(row).toEqual({ name: "食料品", disabled_at: expect.any(Number) });

    // 無効なカテゴリでは新しい取引を記録できない
    const res = await post("/transactions", {
      kind: "expense",
      date: "2026-01-05",
      amount: "100",
      account_id: String(await idOf("accounts", "銀行")),
      category_id: String(id),
    });
    expect(res.status).toBe(422);

    await post(`/categories/${id}/enable`);
    await post(`/categories/${id}`, { name: "食費" });
    row = await env.DB.prepare("SELECT name, disabled_at FROM categories WHERE id = ?")
      .bind(id)
      .first();
    expect(row).toEqual({ name: "食費", disabled_at: null });
  });

  it("他のユーザーの口座は操作できない", async () => {
    const id = await idOf("accounts", "銀行");
    const res = await post(`/accounts/${id}`, { name: "乗っ取り" }, "mallory@example.com");
    expect(res.status).toBe(404);
  });
});

describe("取引", () => {
  it("収入・支出を記録・編集・削除できる", async () => {
    const bank = await idOf("accounts", "銀行");
    const food = await idOf("categories", "食費");
    const res = await post("/transactions", {
      kind: "expense",
      date: "2026-01-05",
      amount: "1,500",
      account_id: String(bank),
      category_id: String(food),
      memo: "スーパー",
    });
    expect(res.status).toBe(303);
    expect(res.headers.get("Location")).toBe("/transactions?month=2026-01");

    const tx = await env.DB.prepare(
      "SELECT id, amount, memo FROM transactions WHERE memo = 'スーパー'",
    ).first<{
      id: number;
      amount: number;
    }>();
    expect(tx).toMatchObject({ amount: -1500 });

    const list = await (await request("/transactions?month=2026-01")).text();
    expect(list).toContain("スーパー");

    const edit = await request(`/transactions/${tx!.id}/edit`);
    expect(await edit.text()).toContain('value="1500"');
    const others = await request(`/transactions/${tx!.id}/edit`, { email: "mallory@example.com" });
    expect(others.status).toBe(404);
    expect((await request("/transactions/abc/edit")).status).toBe(400);

    await post(`/transactions/${tx!.id}`, {
      kind: "expense",
      date: "2026-01-06",
      amount: "2000",
      account_id: String(bank),
      category_id: String(food),
      memo: "",
    });
    const updated = await env.DB.prepare("SELECT date, amount, memo FROM transactions WHERE id = ?")
      .bind(tx!.id)
      .first();
    expect(updated).toEqual({ date: "2026-01-06", amount: -2000, memo: null });

    expect((await post(`/transactions/${tx!.id}/delete`)).status).toBe(303);
    expect(await count("SELECT count(*) AS n FROM transactions WHERE id = ?", tx!.id)).toBe(0);
  });

  it("入力に誤りがあれば入力値とエラーを表示する", async () => {
    const res = await post("/transactions", {
      kind: "expense",
      date: "2026-01-05",
      amount: "abc",
      account_id: "",
      category_id: "",
      memo: "残る",
    });
    expect(res.status).toBe(422);
    const html = await res.text();
    expect(html).toContain("金額は1以上の整数で入力してください");
    expect(html).toContain("口座を選んでください");
    expect(html).toContain('value="残る"');
  });

  it("他のユーザーの口座では記録できない", async () => {
    await post("/accounts", { name: "他人の口座" }, "mallory@example.com");
    await post("/categories", { name: "他人のカテゴリ" }, "mallory@example.com");
    const res = await post("/transactions", {
      kind: "income",
      date: "2026-01-05",
      amount: "100",
      account_id: String(await idOf("accounts", "他人の口座")),
      category_id: String(await idOf("categories", "給与")),
    });
    expect(res.status).toBe(422);
  });

  it("振替は 2 行で記録し、編集・削除は両方に反映する", async () => {
    const bank = await idOf("accounts", "銀行");
    const card = await idOf("accounts", "カード");
    const res = await post("/transactions", {
      kind: "transfer",
      date: "2026-01-27",
      amount: "30000",
      account_id: String(bank),
      to_account_id: String(card),
      memo: "カード引き落とし",
    });
    expect(res.status).toBe(303);
    const rows = await env.DB.prepare(
      "SELECT id, account_id, amount, transfer_id FROM transactions WHERE memo = 'カード引き落とし' ORDER BY amount",
    ).all<{ id: number; account_id: number; amount: number; transfer_id: string }>();
    expect(rows.results.map((r) => [r.account_id, r.amount])).toEqual([
      [bank, -30000],
      [card, 30000],
    ]);
    expect(rows.results[0]!.transfer_id).toBe(rows.results[1]!.transfer_id);

    // 入金側の行から編集しても、振替元・振替先は正しく扱う
    const inbound = rows.results[1]!;
    const edit = await (await request(`/transactions/${inbound.id}/edit`)).text();
    expect(edit).toContain("振替を編集");
    expect(edit).toContain(`name="account_id"`);
    expect(edit).not.toContain(`name="category_id"`);
    await post(`/transactions/${inbound.id}`, {
      kind: "transfer",
      date: "2026-01-28",
      amount: "25000",
      account_id: String(bank),
      to_account_id: String(card),
      memo: "カード引き落とし",
    });
    const sums = await env.DB.prepare(
      "SELECT sum(amount) AS total, count(DISTINCT date) AS dates, max(date) AS date FROM transactions WHERE transfer_id = ?",
    )
      .bind(inbound.transfer_id)
      .first();
    expect(sums).toEqual({ total: 0, dates: 1, date: "2026-01-28" });

    // 編集で収入・支出に変えることはできない
    const changed = await post(`/transactions/${inbound.id}`, {
      kind: "expense",
      date: "2026-01-28",
      amount: "25000",
      account_id: String(bank),
      category_id: String(await idOf("categories", "食費")),
    });
    expect(changed.status).toBe(422);
    expect(await changed.text()).toContain("収入・支出と振替は相互に変更できません");

    await post(`/transactions/${inbound.id}/delete`);
    expect(
      await count(
        "SELECT count(*) AS n FROM transactions WHERE transfer_id = ?",
        inbound.transfer_id,
      ),
    ).toBe(0);
  });

  it("振替元と振替先が同じならエラー", async () => {
    const bank = String(await idOf("accounts", "銀行"));
    const res = await post("/transactions", {
      kind: "transfer",
      date: "2026-01-27",
      amount: "100",
      account_id: bank,
      to_account_id: bank,
    });
    expect(res.status).toBe(422);
    expect(await res.text()).toContain("振替元と振替先には別の口座を選んでください");
  });

  it("種別がなければエラー", async () => {
    const res = await post("/transactions", { date: "2026-01-27", amount: "100" });
    expect(res.status).toBe(422);
    expect(await res.text()).toContain("支出・収入・振替のいずれかを選んでください");
  });
});

describe("残高と CSV", () => {
  it("残高を記録し、資産推移・収支を CSV で出力する", async () => {
    const bank = await idOf("accounts", "銀行");
    const card = await idOf("accounts", "カード");
    const salary = await idOf("categories", "給与");
    const food = await idOf("categories", "食費");

    const record = (account: number, date: string, balance: string) =>
      post("/balances", { account_id: String(account), date, balance });
    expect((await record(bank, "2026-01-31", "100,000")).status).toBe(303);
    expect((await record(card, "2026-01-31", "-20000")).status).toBe(303);
    // 同じ口座・日付は上書きされる
    await record(bank, "2026-01-31", "120000");
    expect(
      await count("SELECT count(*) AS n FROM balance_snapshots WHERE account_id = ?", bank),
    ).toBe(1);

    await post("/transactions", {
      kind: "income",
      date: "2026-02-25",
      amount: "300000",
      account_id: String(bank),
      category_id: String(salary),
      memo: "=給与",
    });
    await post("/transactions", {
      kind: "expense",
      date: "2026-02-26",
      amount: "5000",
      account_id: String(card),
      category_id: String(food),
    });

    const assets = await request("/export/assets.csv");
    expect(assets.headers.get("Content-Type")).toContain("text/csv");
    expect(assets.headers.get("Content-Disposition")).toMatch(
      /attachment; filename="assets-.*\.csv"/,
    );
    const assetLines = (await assets.text()).replace(/^﻿/, "").split("\r\n");
    expect(assetLines[0]).toBe("月,基準日,銀行,カード,証券,合計");
    expect(assetLines[1]).toBe("2026-01,2026-01-31,120000,-20000,0,100000");
    expect(assetLines[2]).toBe("2026-02,2026-02-28,420000,-25000,0,395000");

    const tx = await (await request("/export/transactions.csv")).text();
    const txLines = tx.replace(/^﻿/, "").split("\r\n");
    expect(txLines[0]).toBe("ID,日付,種別,口座,カテゴリ,振替相手の口座,振替ID,金額,メモ");
    expect(txLines.some((l) => /^\d+,2026-02-25,収入,銀行,給与,,,300000,'=給与$/.test(l))).toBe(
      true,
    );
    expect(txLines.some((l) => /^\d+,2026-02-26,支出,カード,食費,,,-5000,$/.test(l))).toBe(true);

    // 他のユーザーのデータは含まない
    expect(tx).not.toContain("他人の口座");
    const other = await request("/export/transactions.csv", { email: "mallory@example.com" });
    expect((await other.text()).replace(/^﻿/, "").split("\r\n").filter(Boolean)).toHaveLength(1);
  });

  it("残高の記録を口座 × 日付の表で表示する", async () => {
    const html = await (await request("/balances")).text();
    expect(html).toContain("<th class=");
    expect(html).toContain("2026-01-31");
    expect(html).toContain("¥120,000");
  });

  it("今日・昨日の列は記録と取引から計算し、昨日まで編集できる", async () => {
    const bank = await idOf("accounts", "銀行");
    const todayDate = today();
    const yesterday = addDays(todayDate, -1);
    const html = await (await request("/balances")).text();
    expect(html).toContain(todayDate);
    // 昨日のセルは編集フォームへのリンク、今日のセルはリンクにしない
    expect(html).toContain(`/balances/edit?account_id=${bank}&amp;date=${yesterday}`);
    expect(html).not.toContain(`/balances/edit?account_id=${bank}&amp;date=${todayDate}`);

    // 編集フォームの初期値は、記録がなければ直前の記録と取引から計算した残高
    // (2026-01-31 の記録 120,000 + 2026-02-25 の給与 300,000)
    const form = await (
      await request(`/balances/edit?account_id=${bank}&date=${yesterday}`)
    ).text();
    expect(form).toContain('name="balance" value="420000"');
    // 今日以降と、他のユーザーの口座の編集ページは無い
    expect((await request(`/balances/edit?account_id=${bank}&date=${todayDate}`)).status).toBe(404);
    expect(
      (
        await request(`/balances/edit?account_id=${bank}&date=${yesterday}`, {
          email: "mallory@example.com",
        })
      ).status,
    ).toBe(404);

    const save = (date: string, balance: string) =>
      post("/balances", { account_id: String(bank), date, balance });
    expect((await save(todayDate, "1")).status).toBe(400);
    const invalid = await save(yesterday, "abc");
    expect(invalid.status).toBe(422);
    expect(await invalid.text()).toContain("残高は整数で入力してください");
    expect((await save(yesterday, "430000")).status).toBe(303);
    expect(
      await count(
        "SELECT count(*) AS n FROM balance_snapshots WHERE account_id = ? AND date = ? AND balance = 430000",
        bank,
        yesterday,
      ),
    ).toBe(1);

    // 他のユーザーの口座には記録できない
    const res = await post(
      "/balances",
      { account_id: String(bank), date: yesterday, balance: "1" },
      "mallory@example.com",
    );
    expect(res.status).toBe(404);
  });

  it("残高の記録を削除できる", async () => {
    const id = (await env.DB.prepare("SELECT id FROM balance_snapshots LIMIT 1").first<{
      id: number;
    }>())!.id;
    expect((await post(`/balances/${id}/delete`)).status).toBe(303);
    expect(await count("SELECT count(*) AS n FROM balance_snapshots WHERE id = ?", id)).toBe(0);
  });

  it("ダッシュボードに年ごとのカテゴリ別の集計を表示する", async () => {
    const html = await (await request("/?year=2026")).text();
    expect(html).toContain("給与");
    expect(html).toContain("¥300,000");
  });
});

describe("不正なパス・クエリ", () => {
  it.each([
    "/transactions/abc/edit",
    "/transactions/0/edit",
    "/balances/edit",
    "/balances/edit?account_id=1&date=2026-13-01",
  ])("GET %s は 400", async (path) => {
    expect((await request(path)).status).toBe(400);
  });

  it.each(["/accounts/abc", "/categories/0/disable", "/balances/abc/delete"])(
    "POST %s は 400",
    async (path) => {
      expect((await post(path, { name: "x" })).status).toBe(400);
    },
  );

  it.each(["/transactions?month=2026-13&account_id=x", "/?year=abc"])(
    "不正なクエリは指定がないものとして %s を表示する",
    async (path) => {
      expect((await request(path)).status).toBe(200);
    },
  );
});

describe("レート制限", () => {
  it("同じ IP からのリクエストが多すぎると 429 を返す", async () => {
    const headers = { "CF-Connecting-IP": "203.0.113.1" };
    for (let i = 0; i < 60; i++) {
      expect((await request("/", { headers })).status).toBe(200);
    }
    const res = await request("/", { headers });
    expect(res.status).toBe(429);

    const other = await request("/", { headers: { "CF-Connecting-IP": "203.0.113.2" } });
    expect(other.status).toBe(200);
  });
});
