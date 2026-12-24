import type { BalanceTable } from "../../../models/balance/balance.ts";
import type { Master } from "../../../models/master/master.ts";
import { Amount } from "../components/amount.tsx";
import { Layout } from "../layout.tsx";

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
      <div class="balances-page">
        <section>
          {table.rows.length === 0 ? (
            <p class="muted">
              口座がありません。<a href="/settings#accounts">設定</a>で口座を登録してください。
            </p>
          ) : (
            <>
              <div class="wrap">
                {/* 口座の列はスクロール領域の外に置き、横にスクロールしても動かないようにする */}
                <table class="accounts">
                  <thead>
                    <tr>
                      <th>口座</th>
                    </tr>
                  </thead>
                  <tbody>
                    {table.rows.map(({ account }) => (
                      <tr>
                        <th
                          scope="row"
                          class={account.disabled_at ? "disabled-account" : undefined}
                        >
                          {account.name}
                        </th>
                      </tr>
                    ))}
                  </tbody>
                </table>
                <div class="scroll">
                  <table class="history">
                    <thead>
                      <tr>
                        {table.dates.map((d) => (
                          <th class="num">{d}</th>
                        ))}
                      </tr>
                    </thead>
                    <tbody>
                      {table.rows.map(({ account, cells }) => (
                        <tr class={account.disabled_at ? "disabled" : undefined}>
                          {cells.map((cell, i) => {
                            const date = table.dates[i]!;
                            const content = cell ? <Amount value={cell.balance} sign /> : "—";
                            return (
                              <td
                                class={[
                                  "num",
                                  cell && cell.kind !== "recorded" && "unrecorded",
                                  !cell && "empty",
                                ]
                                  .filter(Boolean)
                                  .join(" ")}
                              >
                                {date < today ? (
                                  <a href={editUrl(account.id, date)} class="cell-link">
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
      </div>
    </Layout>
  );
}
