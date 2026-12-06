import { today } from "../../lib/date.ts";
import { parseForm, parseOrUndefined } from "../../lib/validation.ts";
import * as masters from "../../repositories/masters.ts";
import type { MasterTable } from "../../repositories/masters.ts";
import { idSchema } from "../../schemas/common.ts";
import { nameFormSchema } from "../../schemas/master.ts";
import { balancesOn } from "../../services/asset-trend.ts";
import type { AppContext } from "../../types.ts";
import { Amount } from "../components/amount.tsx";
import { FieldError, FormAlert, type FormState, Input } from "../components/form.tsx";
import { Layout } from "../layout.tsx";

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

const DUPLICATE = "同じ名前がすでに登録されています";

type Props = {
  c: AppContext;
  table: MasterTable;
  create?: FormState;
  edit?: { id: number } & FormState;
};

/** 口座は現在の残高も表示する */
async function loadItems(c: AppContext, table: MasterTable) {
  const userId = c.var.user.id;
  if (table === "accounts") {
    const { accounts, balances } = await balancesOn(c.env.DB, userId, today());
    return { items: accounts, balances };
  }
  return { items: await masters.listMasters(c.env.DB, table, userId), balances: undefined };
}

/** 口座 (/accounts) とカテゴリ (/categories) の一覧 */
export async function MastersPage({ c, table, create, edit }: Props) {
  const { items, balances } = await loadItems(c, table);
  const label = MASTER_LABELS[table];
  return (
    <Layout title={label} path={`/${table}`}>
      <h1>{label}</h1>
      <p class="muted small">{DESCRIPTIONS[table]}</p>

      <section class="card">
        <h2>{label}を追加</h2>
        <FormAlert errors={create?.errors} />
        <form method="post" action={`/${table}`} class="row">
          <Input
            label="名前"
            name="name"
            value={create?.values?.name}
            error={create?.errors?.name}
            required
            maxlength={50}
          />
          <button type="submit" class="primary">
            追加
          </button>
        </form>
      </section>

      <section class="card">
        {items.length === 0 ? (
          <p class="muted">{label}がまだありません。</p>
        ) : (
          <table>
            <thead>
              <tr>
                <th>名前</th>
                {balances && <th class="num">現在の残高</th>}
                <th>操作</th>
              </tr>
            </thead>
            <tbody>
              {items.map((item) => {
                const editing = edit?.id === item.id ? edit : undefined;
                return (
                  <tr class={item.disabled_at ? "disabled" : undefined}>
                    <td>
                      <form method="post" action={`/${table}/${item.id}`} class="row">
                        <input
                          name="name"
                          value={editing?.values?.name ?? item.name}
                          aria-label={`${item.name}の名前`}
                          aria-invalid={editing?.errors?.name ? "true" : undefined}
                          required
                          maxlength={50}
                        />
                        <button type="submit">名前を変更</button>
                        {item.disabled_at && <span class="badge">無効</span>}
                      </form>
                      <FieldError message={editing?.errors?.name} />
                    </td>
                    {balances && (
                      <td class="num">
                        <Amount value={balances.get(item.id) ?? 0} sign />
                      </td>
                    )}
                    <td>
                      <div class="actions">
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
                          <button type="submit" class="link">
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

/** 自分の口座・カテゴリの ID をパスから取り出す。見つからなければ undefined */
async function findOwnedId(c: AppContext, table: MasterTable) {
  const id = parseOrUndefined(idSchema, c.req.param("id"));
  if (id === undefined) return undefined;
  return (await masters.findMaster(c.env.DB, table, c.var.user.id, id)) ? id : undefined;
}

/** 追加 (POST /accounts, /categories) */
export async function createMaster(c: AppContext, table: MasterTable) {
  const userId = c.var.user.id;
  const form = await parseForm(c.req.raw, nameFormSchema);
  if (!form.success) {
    return c.html(<MastersPage c={c} table={table} create={form} />, 422);
  }
  if (await masters.existsMasterName(c.env.DB, table, userId, form.data.name)) {
    const create = { values: { name: form.data.name }, errors: { name: DUPLICATE } };
    return c.html(<MastersPage c={c} table={table} create={create} />, 422);
  }
  await masters.createMaster(c.env.DB, table, userId, form.data.name);
  return c.redirect(`/${table}`, 303);
}

/** 名前の変更 (POST /accounts/:id, /categories/:id) */
export async function renameMaster(c: AppContext, table: MasterTable) {
  const userId = c.var.user.id;
  const id = await findOwnedId(c, table);
  if (id === undefined) return c.notFound();
  const form = await parseForm(c.req.raw, nameFormSchema);
  if (!form.success) {
    return c.html(<MastersPage c={c} table={table} edit={{ id, ...form }} />, 422);
  }
  if (await masters.existsMasterName(c.env.DB, table, userId, form.data.name, id)) {
    const edit = { id, values: { name: form.data.name }, errors: { name: DUPLICATE } };
    return c.html(<MastersPage c={c} table={table} edit={edit} />, 422);
  }
  await masters.renameMaster(c.env.DB, table, userId, id, form.data.name);
  return c.redirect(`/${table}`, 303);
}

/** 無効化・再有効化 (POST /accounts/:id/disable, /accounts/:id/enable など) */
export async function setMasterDisabled(c: AppContext, table: MasterTable, disabled: boolean) {
  const id = await findOwnedId(c, table);
  if (id === undefined) return c.notFound();
  await masters.setMasterDisabled(c.env.DB, table, c.var.user.id, id, disabled);
  return c.redirect(`/${table}`, 303);
}
