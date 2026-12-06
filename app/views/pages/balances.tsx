import type { BalanceTable } from "../../lib/balance.ts";
import type { Master } from "../../repositories/masters.ts";
import { Amount } from "../components/amount.tsx";
import { Layout } from "../layout.tsx";
import ui from "../components/ui.module.css";
import styles from "./balances.module.css";

type Props = {
  today: string;
  table: BalanceTable<Master>;
};

function editUrl(accountId: number, date: string): string {
  return `/balances/edit?account_id=${accountId}&date=${date}`;
}

export function BalancesPage({ today, table }: Props) {
  return (
    <Layout title="残高" path="/balances">
      <h1>残高</h1>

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
                      <th class={ui.num}>{d}</th>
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
                        const content = cell ? <Amount value={cell.balance} sign /> : "—";
                        return (
                          <td
                            class={[
                              ui.num,
                              cell?.kind === "carried" && styles.carried,
                              cell?.kind === "computed" && styles.computed,
                              !cell && styles.empty,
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
