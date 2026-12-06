import type { Master, MasterTable } from "../../repositories/masters.ts";
import { Amount } from "../components/amount.tsx";
import { FieldError, FormAlert, type FormState, Input } from "../components/form.tsx";
import { Layout } from "../layout.tsx";
import ui from "../components/ui.module.css";

export const MASTER_LABELS: Record<MasterTable, string> = {
  accounts: "口座",
  categories: "カテゴリ",
};

const DESCRIPTIONS: Record<MasterTable, string> = {
  accounts:
    "銀行口座・証券口座・クレジットカードなど。負債の口座は残高がマイナスになります。無効にしても過去の取引・集計には残ります。",
  categories:
    "収入・支出の分類。収入か支出かは取引ごとに選びます。無効にしても過去の取引・集計には残ります。",
};

type Props = {
  table: MasterTable;
  items: Master[];
  /** 口座の現在残高 */
  balances?: Map<number, number>;
  create?: FormState;
  edit?: { id: number } & FormState;
};

export function MastersPage({ table, items, balances, create, edit }: Props) {
  const label = MASTER_LABELS[table];
  return (
    <Layout title={label} path={`/${table}`}>
      <h1>{label}</h1>
      <p class={`${ui.muted} ${ui.small}`}>{DESCRIPTIONS[table]}</p>

      <section class={ui.card}>
        <h2>{label}を追加</h2>
        <FormAlert errors={create?.errors} />
        <form method="post" action={`/${table}`} class={ui.row}>
          <Input
            label="名前"
            name="name"
            value={create?.values?.name}
            error={create?.errors?.name}
            required
            maxlength={50}
          />
          <button type="submit" class={ui.primary}>
            追加
          </button>
        </form>
      </section>

      <section class={ui.card}>
        {items.length === 0 ? (
          <p class={ui.muted}>{label}がまだありません。</p>
        ) : (
          <table>
            <thead>
              <tr>
                <th>名前</th>
                {balances && <th class={ui.num}>現在の残高</th>}
                <th>操作</th>
              </tr>
            </thead>
            <tbody>
              {items.map((item) => {
                const editing = edit?.id === item.id ? edit : undefined;
                return (
                  <tr class={item.disabled_at ? ui.disabled : undefined}>
                    <td>
                      <form method="post" action={`/${table}/${item.id}`} class={ui.row}>
                        <input
                          name="name"
                          value={editing?.values?.name ?? item.name}
                          aria-label={`${item.name}の名前`}
                          aria-invalid={editing?.errors?.name ? "true" : undefined}
                          required
                          maxlength={50}
                        />
                        <button type="submit">名前を変更</button>
                        {item.disabled_at && <span class={ui.badge}>無効</span>}
                      </form>
                      <FieldError message={editing?.errors?.name} />
                    </td>
                    {balances && (
                      <td class={ui.num}>
                        <Amount value={balances.get(item.id) ?? 0} sign />
                      </td>
                    )}
                    <td>
                      <div class={ui.actions}>
                        {table === "accounts" && (
                          <a href={`/transactions?account_id=${item.id}`}>取引</a>
                        )}
                        {table === "categories" && (
                          <a href={`/transactions?category_id=${item.id}`}>取引</a>
                        )}
                        <form
                          method="post"
                          action={`/${table}/${item.id}/${item.disabled_at ? "enable" : "disable"}`}
                        >
                          <button type="submit" class={ui.link}>
                            {item.disabled_at ? "有効にする" : "無効にする"}
                          </button>
                        </form>
                      </div>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        )}
      </section>
    </Layout>
  );
}
