import type { BalanceTable, Snapshot } from "../../lib/balance.ts";
import { addDays } from "../../lib/date.ts";
import type { Master } from "../../repositories/masters.ts";
import { Amount } from "../components/amount.tsx";
import { DeleteButton, FormAlert, type FormState, Input } from "../components/form.tsx";
import { Layout } from "../layout.tsx";
import ui from "../components/ui.module.css";
import styles from "./balances.module.css";

/** 1つの口座・日付の残高の編集フォーム */
export type BalanceEditor = {
  account: Master;
  date: string;
  /** その日の記録 */
  record?: Snapshot & { id: number };
  /** その日の記録を除き、直前の記録と取引から計算した残高 */
  calculated: number;
  form: FormState;
};

type Props = {
  today: string;
  table: BalanceTable<Master>;
  editor?: BalanceEditor;
};

function editUrl(accountId: number, date: string): string {
  return `/balances?account_id=${accountId}&date=${date}`;
}

export function BalancesPage({ today, table, editor }: Props) {
  return (
    <Layout title="残高" path="/balances">
      <h1>残高</h1>
      {editor && <Editor {...editor} />}

      <section class={ui.card}>
        {table.rows.length === 0 ? (
          <p class={ui.muted}>
            口座がありません。<a href="/settings#accounts">設定</a>で口座を登録してください。
          </p>
        ) : (
          <>
            <p class={`${styles.legend} ${ui.muted} ${ui.small}`}>
              各日の日末の残高です。金額を押すと、その日の残高を記録・編集できます (昨日まで)。
              <br />
              <span class={styles.computed}>斜体</span>
              は記録と取引から計算した残高 (今日・昨日)、
              <span class={styles.carried}>薄い表示</span>
              は記録がなく直前の記録を引き継いだ残高です。
            </p>
            <div class={styles.scroll}>
              <table class={styles.history}>
                <thead>
                  <tr>
                    <th>口座</th>
                    {table.dates.map((d) => (
                      <th class={ui.num}>
                        {d}
                        {d === today && <div class={styles.day}>今日</div>}
                        {d === addDays(today, -1) && <div class={styles.day}>昨日</div>}
                      </th>
                    ))}
                  </tr>
                </thead>
                <tbody>
                  {table.rows.map(({ account, cells }) => (
                    <tr class={account.disabled_at ? ui.disabled : undefined}>
                      <th scope="row">
                        {account.name}
                        {account.disabled_at && <span class={ui.badge}>無効</span>}
                      </th>
                      {cells.map((cell, i) => {
                        const date = table.dates[i]!;
                        const selected = editor?.account.id === account.id && editor.date === date;
                        const content = cell ? <Amount value={cell.balance} sign /> : "—";
                        return (
                          <td
                            class={[
                              ui.num,
                              cell?.kind === "carried" && styles.carried,
                              cell?.kind === "computed" && styles.computed,
                              !cell && styles.empty,
                              selected && styles.selected,
                            ]
                              .filter(Boolean)
                              .join(" ")}
                          >
                            {date < today ? (
                              <a href={editUrl(account.id, date)} class={styles.cellLink}>
                                {content}
                              </a>
                            ) : (
                              content
                            )}
                          </td>
                        );
                      })}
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

function Editor({ account, date, record, calculated, form }: BalanceEditor) {
  const errors = form.errors ?? {};
  return (
    <section class={ui.card}>
      <h2>
        {account.name} の {date} の残高
      </h2>
      <p class={`${ui.muted} ${ui.small}`}>
        その日の取引を反映した日末の残高を記録します。取引の積み上げと食い違う場合は記録した残高が優先されます。
        <br />
        {record ? "記録あり" : "記録なし"} / 直前の記録と取引から計算した残高:{" "}
        <Amount value={calculated} sign />
      </p>
      {account.disabled_at ? (
        <p class={ui.muted}>無効な口座には記録できません。</p>
      ) : (
        <>
          <FormAlert errors={errors} />
          <form method="post" action="/balances" class={ui.row}>
            <input type="hidden" name="account_id" value={String(account.id)} />
            <input type="hidden" name="date" value={date} />
            <Input
              label="残高 (円)"
              name="balance"
              value={form.values?.balance}
              error={errors.balance}
              inputmode="numeric"
              required
            />
            <button type="submit" class={ui.primary}>
              保存
            </button>
          </form>
        </>
      )}
      <div class={ui.actions} style="margin-top: 12px">
        {record && <DeleteButton action={`/balances/${record.id}/delete`} />}
        <a href="/balances">閉じる</a>
      </div>
    </section>
  );
}
