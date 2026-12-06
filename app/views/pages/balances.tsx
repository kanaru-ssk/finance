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
      <section>
        {table.rows.length === 0 ? (
          <p class={ui.muted}>
            口座がありません。<a href="/settings#accounts">設定</a>で口座を登録してください。
          </p>
        ) : (
          <>
            <div class={styles.wrap}>
              {/* 口座の列はスクロール領域の外に置き、横にスクロールしても動かないようにする */}
              <table class={styles.accounts}>
                <thead>
                  <tr>
                    <th>口座</th>
                  </tr>
                </thead>
                <tbody>
                  {table.rows.map(({ account }) => (
                    <tr class={account.disabled_at ? ui.disabled : undefined}>
                      <th scope="row">
                        {account.name}
                        {account.disabled_at && <span class={ui.badge}>無効</span>}
                      </th>
                    </tr>
                  ))}
                </tbody>
              </table>
              <div class={styles.scroll}>
                <table class={styles.history}>
                  <thead>
                    <tr>
                      {table.dates.map((d) => (
                        <th class={ui.num}>{d}</th>
                      ))}
                    </tr>
                  </thead>
                  <tbody>
                    {table.rows.map(({ account, cells }) => (
                      <tr class={account.disabled_at ? ui.disabled : undefined}>
                        {cells.map((cell, i) => {
                          const date = table.dates[i]!;
                          const content = cell ? <Amount value={cell.balance} sign /> : "—";
                          return (
                            <td
                              class={[
                                ui.num,
                                cell && cell.kind !== "recorded" && styles.unrecorded,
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
            </div>
          </>
        )}
      </section>
    </Layout>
  );
}
