import type { Master, MasterTable } from "../../../models/master/master.ts";
import { Button } from "../components/button.tsx";
import { FieldError, FormAlert, type FormState, Input, TextInput } from "../components/form.tsx";
import { Layout } from "../layout.tsx";

const LABELS: Record<MasterTable, string> = {
  accounts: "口座",
  categories: "カテゴリ",
};

const DESCRIPTIONS: Record<MasterTable, string> = {
  accounts:
    "銀行口座・証券口座・クレジットカードなど。負債の口座は残高がマイナスになります。無効にしても過去の取引・集計には残ります。",
  categories:
    "収入・支出の分類。収入か支出かは取引ごとに選びます。無効にしても過去の取引・集計には残ります。",
};

/** 入力エラーで再表示するときの、口座・カテゴリどちらのどのフォームか */
export type MasterFormState = {
  table: MasterTable;
  create?: FormState;
  edit?: { id: number } & FormState;
};

type Props = {
  accounts: Master[];
  categories: Master[];
  form?: MasterFormState;
};

export function SettingsPage({ accounts, categories, form }: Props) {
  return (
    <Layout title="設定" path="/settings">
      <div class="settings-page">
        <h1>設定</h1>
        <MasterSection table="accounts" items={accounts} form={form} />
        <MasterSection table="categories" items={categories} form={form} />
      </div>
    </Layout>
  );
}

function MasterSection({
  table,
  items,
  form,
}: {
  table: MasterTable;
  items: Master[];
  form?: MasterFormState;
}) {
  const label = LABELS[table];
  const create = form?.table === table ? form.create : undefined;
  const edit = form?.table === table ? form.edit : undefined;
  return (
    <section class="card" id={table}>
      <h2>{label}</h2>
      <p class="muted small">{DESCRIPTIONS[table]}</p>
      <FormAlert errors={create?.errors} />
      <form method="post" action={`/${table}`} class="row add-form">
        <Input
          label={`${label}を追加`}
          name="name"
          value={create?.values?.name}
          error={create?.errors?.name}
          required
          maxlength={50}
        />
        <Button variant="primary">追加</Button>
      </form>
      {items.length === 0 ? (
        <p class="muted">{label}がまだありません。</p>
      ) : (
        <table>
          <thead>
            <tr>
              <th>名前</th>
              <th>操作</th>
            </tr>
          </thead>
          <tbody>
            {items.map((item) => {
              const editing = edit?.id === item.id ? edit : undefined;
              return (
                <tr class={item.disabled_at ? "disabled" : undefined}>
                  <td>
                    <form method="post" action={`/${table}/${item.id}`} class="row name-form">
                      <TextInput
                        name="name"
                        value={editing?.values?.name ?? item.name}
                        aria-label={`${item.name}の名前`}
                        invalid={!!editing?.errors?.name}
                        required
                        maxlength={50}
                      />
                      <Button>名前を変更</Button>
                      {item.disabled_at && <span class="badge">無効</span>}
                    </form>
                    <FieldError message={editing?.errors?.name} />
                  </td>
                  <td>
                    <div class="actions">
                      <a
                        href={`/transactions?${table === "accounts" ? "account_id" : "category_id"}=${item.id}`}
                      >
                        取引
                      </a>
                      <form
                        method="post"
                        action={`/${table}/${item.id}/${item.disabled_at ? "enable" : "disable"}`}
                      >
                        <Button variant="text">
                          {item.disabled_at ? "有効にする" : "無効にする"}
                        </Button>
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
  );
}
