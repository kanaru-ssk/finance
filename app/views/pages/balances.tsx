import { today as todayJst } from "../../lib/date.ts";
import { type FieldErrors, parseForm, parseOrUndefined } from "../../lib/validation.ts";
import {
  deleteSnapshot,
  listSnapshots,
  upsertSnapshots,
} from "../../repositories/balance-snapshots.ts";
import { snapshotFormSchema } from "../../schemas/balance-snapshot.ts";
import { idSchema } from "../../schemas/common.ts";
import { balancesOn } from "../../services/asset-trend.ts";
import type { AppContext } from "../../types.ts";
import { Amount } from "../components/amount.tsx";
import {
  DeleteButton,
  FieldError,
  FormAlert,
  type FormState,
  Input,
  Select,
} from "../components/form.tsx";
import { Layout } from "../layout.tsx";

export async function BalancesPage({ c, form }: { c: AppContext; form?: FormState }) {
  const userId = c.var.user.id;
  const today = todayJst();
  const accountId = parseOrUndefined(idSchema, c.req.query("account_id"));
  const [{ accounts, balances }, snapshots] = await Promise.all([
    balancesOn(c.env.DB, userId, today),
    listSnapshots(c.env.DB, userId, accountId),
  ]);
  const active = accounts.filter((a) => !a.disabled_at);
  const total = accounts.reduce((s, a) => s + (balances.get(a.id) ?? 0), 0);
  const values = form?.values ?? {};
  const errors = form?.errors ?? {};

  return (
    <Layout title="残高" path="/balances">
      <div class="spread">
        <h1>残高</h1>
        <a class="button" href="/export/assets.csv">
          資産推移 CSV ダウンロード
        </a>
      </div>

      <div class="grid">
        <section class="card">
          <h2>現在の残高 ({today})</h2>
          {accounts.length === 0 ? (
            <p class="muted">
              <a href="/accounts">口座</a>を登録してください。
            </p>
          ) : (
            <table>
              <tbody>
                {accounts.map((a) => (
                  <tr class={a.disabled_at ? "disabled" : undefined}>
                    <td>
                      {a.name}
                      {a.disabled_at && <span class="badge">無効</span>}
                    </td>
                    <td class="num">
                      <Amount value={balances.get(a.id) ?? 0} sign />
                    </td>
                  </tr>
                ))}
              </tbody>
              <tfoot>
                <tr>
                  <td>合計 (純資産)</td>
                  <td class="num">
                    <Amount value={total} sign />
                  </td>
                </tr>
              </tfoot>
            </table>
          )}
        </section>

        <section class="card">
          <h2>残高を記録</h2>
          <p class="muted small">
            その日の取引を反映した日末の残高を記録します。取引の積み上げと食い違う場合は記録した残高が優先されます。空欄の口座は記録しません。同じ日付の記録は上書きされます。
          </p>
          {active.length === 0 ? (
            <p class="muted">有効な口座がありません。</p>
          ) : (
            <>
              <FormAlert errors={errors} />
              <form method="post" action="/balances" class="stacked">
                <Input
                  label="日付"
                  name="date"
                  type="date"
                  value={values.date ?? today}
                  error={errors.date}
                  required
                />
                {active.map((a) => {
                  const name = `balance_${a.id}`;
                  return (
                    <label>
                      {a.name}
                      <input
                        name={name}
                        value={values[name] ?? ""}
                        inputmode="numeric"
                        placeholder={`計算上の残高: ${balances.get(a.id) ?? 0}`}
                        aria-invalid={errors[name] ? "true" : undefined}
                      />
                      <FieldError message={errors[name]} />
                    </label>
                  );
                })}
                <div>
                  <button type="submit" class="primary">
                    記録
                  </button>
                </div>
              </form>
            </>
          )}
        </section>
      </div>

      <section class="card" style="margin-top: 16px">
        <div class="spread">
          <h2>残高の記録</h2>
          <form method="get" action="/balances" class="row">
            <Select
              label="口座"
              name="account_id"
              options={accounts}
              value={accountId}
              placeholder="すべて"
            />
            <button type="submit">絞り込み</button>
          </form>
        </div>
        {snapshots.length === 0 ? (
          <p class="muted">記録はありません。</p>
        ) : (
          <table>
            <thead>
              <tr>
                <th>日付</th>
                <th>口座</th>
                <th class="num">残高</th>
                <th>操作</th>
              </tr>
            </thead>
            <tbody>
              {snapshots.map((s) => (
                <tr>
                  <td>{s.date}</td>
                  <td>{s.account_name}</td>
                  <td class="num">
                    <Amount value={s.balance} sign />
                  </td>
                  <td>
                    <DeleteButton action={`/balances/${s.id}/delete`} />
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </section>
    </Layout>
  );
}

/** 残高の記録 (POST /balances) */
export async function recordBalances(c: AppContext) {
  const userId = c.var.user.id;
  const form = await parseForm(c.req.raw, snapshotFormSchema);
  if (!form.success) {
    return c.html(<BalancesPage c={c} form={form} />, 422);
  }
  // 自分の有効な口座だけ記録できる
  const { accounts } = await balancesOn(c.env.DB, userId, form.data.date);
  const active = new Set(accounts.filter((a) => !a.disabled_at).map((a) => a.id));
  const errors: FieldErrors = {};
  for (const e of form.data.entries) {
    if (!active.has(e.account_id)) errors[`balance_${e.account_id}`] = "この口座には記録できません";
  }
  if (Object.keys(errors).length > 0) {
    errors._form = "記録できない口座が含まれています";
    return c.html(<BalancesPage c={c} form={{ values: form.values, errors }} />, 422);
  }
  await upsertSnapshots(c.env.DB, userId, form.data);
  return c.redirect("/balances", 303);
}

/** 残高の記録の削除 (POST /balances/:id/delete) */
export async function deleteBalance(c: AppContext) {
  const id = parseOrUndefined(idSchema, c.req.param("id"));
  if (id === undefined) return c.notFound();
  await deleteSnapshot(c.env.DB, c.var.user.id, id);
  return c.redirect("/balances", 303);
}
