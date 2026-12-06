import type { SnapshotRow } from "../../repositories/balance-snapshots.ts";
import type { Master } from "../../repositories/masters.ts";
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
import ui from "../components/ui.module.css";

type Props = {
  today: string;
  accounts: Master[];
  balances: Map<number, number>;
  snapshots: SnapshotRow[];
  accountId?: number;
  form?: FormState;
};

export function BalancesPage({ today, accounts, balances, snapshots, accountId, form }: Props) {
  const active = accounts.filter((a) => !a.disabled_at);
  const total = accounts.reduce((s, a) => s + (balances.get(a.id) ?? 0), 0);
  const values = form?.values ?? {};
  const errors = form?.errors ?? {};

  return (
    <Layout title="残高" path="/balances">
      <div class={ui.spread}>
        <h1>残高</h1>
        <a class={ui.button} href="/export/assets.csv">
          資産推移 CSV ダウンロード
        </a>
      </div>

      <div class={ui.grid}>
        <section class={ui.card}>
          <h2>現在の残高 ({today})</h2>
          {accounts.length === 0 ? (
            <p class={ui.muted}>
              <a href="/accounts">口座</a>を登録してください。
            </p>
          ) : (
            <table>
              <tbody>
                {accounts.map((a) => (
                  <tr class={a.disabled_at ? ui.disabled : undefined}>
                    <td>
                      {a.name}
                      {a.disabled_at && <span class={ui.badge}>無効</span>}
                    </td>
                    <td class={ui.num}>
                      <Amount value={balances.get(a.id) ?? 0} sign />
                    </td>
                  </tr>
                ))}
              </tbody>
              <tfoot>
                <tr>
                  <td>合計 (純資産)</td>
                  <td class={ui.num}>
                    <Amount value={total} sign />
                  </td>
                </tr>
              </tfoot>
            </table>
          )}
        </section>

        <section class={ui.card}>
          <h2>残高を記録</h2>
          <p class={`${ui.muted} ${ui.small}`}>
            その日の取引を反映した日末の残高を記録します。取引の積み上げと食い違う場合は記録した残高が優先されます。空欄の口座は記録しません。同じ日付の記録は上書きされます。
          </p>
          {active.length === 0 ? (
            <p class={ui.muted}>有効な口座がありません。</p>
          ) : (
            <>
              <FormAlert errors={errors} />
              <form method="post" action="/balances" class={ui.stacked}>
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
                  <button type="submit" class={ui.primary}>
                    記録
                  </button>
                </div>
              </form>
            </>
          )}
        </section>
      </div>

      <section class={ui.card} style="margin-top: 16px">
        <div class={ui.spread}>
          <h2>残高の記録</h2>
          <form method="get" action="/balances" class={ui.row}>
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
          <p class={ui.muted}>記録はありません。</p>
        ) : (
          <table>
            <thead>
              <tr>
                <th>日付</th>
                <th>口座</th>
                <th class={ui.num}>残高</th>
                <th>操作</th>
              </tr>
            </thead>
            <tbody>
              {snapshots.map((s) => (
                <tr>
                  <td>{s.date}</td>
                  <td>{s.account_name}</td>
                  <td class={ui.num}>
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
