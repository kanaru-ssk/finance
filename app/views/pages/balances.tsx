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
  const values = form?.values ?? {};
  const errors = form?.errors ?? {};

  return (
    <Layout title="残高" path="/balances">
      <h1>残高</h1>

      <section class={ui.card}>
        <h2>残高を記録</h2>
        <p class={`${ui.muted} ${ui.small}`}>
          その日の取引を反映した日末の残高を記録します。取引の積み上げと食い違う場合は記録した残高が優先されます。空欄の口座は記録しません。同じ日付の記録は上書きされます。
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
