import type { SnapshotHistory } from "../../lib/balance.ts";
import type { Master } from "../../repositories/masters.ts";
import { Amount } from "../components/amount.tsx";
import { DeleteButton, FieldError, FormAlert, type FormState, Input } from "../components/form.tsx";
import { Layout } from "../layout.tsx";
import ui from "../components/ui.module.css";
import styles from "./balances.module.css";

type Props = {
  today: string;
  accounts: Master[];
  balances: Map<number, number>;
  history: SnapshotHistory<Master>;
  form?: FormState;
};

export function BalancesPage({ today, accounts, balances, history, form }: Props) {
  const active = accounts.filter((a) => !a.disabled_at);
  const values = form?.values ?? {};
  const errors = form?.errors ?? {};

  return (
    <Layout title="残高" path="/balances">
      <h1>残高</h1>

      <section class={ui.card}>
        <h2>残高を記録</h2>
        <p class={`${ui.muted} ${ui.small}`}>
          その日の取引を反映した日末の残高を記録します。取引の積み上げと食い違う場合は記録した残高が優先されます。初期値は直前の記録で、変えた口座だけが記録されます
          (空欄や直前の記録と同じ残高は記録しません)。同じ日付の記録は上書きされます。
        </p>
        {active.length === 0 ? (
          <p class={ui.muted}>
            有効な口座がありません。<a href="/settings#accounts">設定</a>で口座を登録してください。
          </p>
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

      <section class={ui.card}>
        <h2>残高の記録</h2>
        {history.dates.length === 0 ? (
          <p class={ui.muted}>記録はありません。</p>
        ) : (
          <>
            <p class={`${ui.muted} ${ui.small}`}>
              薄い表示は、その日の記録がなく直前の記録の残高を引き継いだものです。
            </p>
            <div class={styles.scroll}>
              <table class={styles.history}>
                <thead>
                  <tr>
                    <th>口座</th>
                    {history.dates.map((d) => (
                      <th class={ui.num}>{d}</th>
                    ))}
                  </tr>
                </thead>
                <tbody>
                  {history.rows.map(({ account, cells }) => (
                    <tr class={account.disabled_at ? ui.disabled : undefined}>
                      <th scope="row">
                        {account.name}
                        {account.disabled_at && <span class={ui.badge}>無効</span>}
                      </th>
                      {cells.map((cell) => (
                        <td
                          class={`${ui.num} ${cell && cell.id === undefined ? styles.carried : ""}`}
                        >
                          {cell && <Amount value={cell.balance} sign />}
                          {cell?.id !== undefined && (
                            <DeleteButton action={`/balances/${cell.id}/delete`} label="×" />
                          )}
                        </td>
                      ))}
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </>
        )}
      </section>
    </Layout>
  );
}
