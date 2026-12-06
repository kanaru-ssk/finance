import type { Master } from "../../repositories/masters.ts";
import { FieldError, FormAlert, type FormState, Input, Select } from "../components/form.tsx";
import { Layout } from "../layout.tsx";
import ui from "../components/ui.module.css";
import styles from "./transaction-form.module.css";

type Props = FormState & {
  action: string;
  accounts: Master[];
  categories: Master[];
  editing: boolean;
};

export function TransactionFormPage({
  action,
  accounts,
  categories,
  values = {},
  errors = {},
  editing,
}: Props) {
  const kind = values.kind ?? "expense";
  const title = editing ? "収入・支出を編集" : "収入・支出を記録";
  return (
    <Layout title={title} path="/transactions">
      <h1>{title}</h1>
      <section class={ui.card}>
        {accounts.length === 0 || categories.length === 0 ? (
          <p>
            先に<a href="/accounts">口座</a>と<a href="/categories">カテゴリ</a>を登録してください。
          </p>
        ) : (
          <>
            <FormAlert errors={errors} />
            <form method="post" action={action} class={ui.stacked}>
              <fieldset>
                <label class={styles.inline}>
                  <input type="radio" name="kind" value="expense" checked={kind === "expense"} />
                  支出
                </label>
                <label class={styles.inline}>
                  <input type="radio" name="kind" value="income" checked={kind === "income"} />
                  収入
                </label>
              </fieldset>
              <FieldError message={errors.kind} />
              <Input
                label="日付"
                name="date"
                type="date"
                value={values.date}
                error={errors.date}
                required
              />
              <Input
                label="金額 (円)"
                name="amount"
                value={values.amount}
                error={errors.amount}
                inputmode="numeric"
                required
              />
              <Select
                label="口座"
                name="account_id"
                options={accounts}
                value={values.account_id}
                error={errors.account_id}
                placeholder="選択してください"
                required
              />
              <Select
                label="カテゴリ"
                name="category_id"
                options={categories}
                value={values.category_id}
                error={errors.category_id}
                placeholder="選択してください"
                required
              />
              <Input
                label="メモ"
                name="memo"
                value={values.memo}
                error={errors.memo}
                maxlength={200}
              />
              <div class={ui.actions}>
                <button type="submit" class={ui.primary}>
                  保存
                </button>
                <a href="/transactions">キャンセル</a>
              </div>
            </form>
          </>
        )}
      </section>
    </Layout>
  );
}

type TransferProps = FormState & { action: string; accounts: Master[]; editing: boolean };

export function TransferFormPage({
  action,
  accounts,
  values = {},
  errors = {},
  editing,
}: TransferProps) {
  const title = editing ? "振替を編集" : "振替を記録";
  return (
    <Layout title={title} path="/transactions">
      <h1>{title}</h1>
      <section class={ui.card}>
        <p class={`${ui.muted} ${ui.small}`}>
          口座間の資金移動
          (引き出し・カードの引き落とし・投資口座への入金など)。収支には含まれません。
        </p>
        {accounts.filter((a) => !a.disabled_at).length < 2 && !editing ? (
          <p>
            振替には<a href="/accounts">口座</a>が2つ以上必要です。
          </p>
        ) : (
          <>
            <FormAlert errors={errors} />
            <form method="post" action={action} class={ui.stacked}>
              <Input
                label="日付"
                name="date"
                type="date"
                value={values.date}
                error={errors.date}
                required
              />
              <Input
                label="金額 (円)"
                name="amount"
                value={values.amount}
                error={errors.amount}
                inputmode="numeric"
                required
              />
              <Select
                label="振替元 (出金)"
                name="from_account_id"
                options={accounts}
                value={values.from_account_id}
                error={errors.from_account_id}
                placeholder="選択してください"
                required
              />
              <Select
                label="振替先 (入金)"
                name="to_account_id"
                options={accounts}
                value={values.to_account_id}
                error={errors.to_account_id}
                placeholder="選択してください"
                required
              />
              <Input
                label="メモ"
                name="memo"
                value={values.memo}
                error={errors.memo}
                maxlength={200}
              />
              <div class={ui.actions}>
                <button type="submit" class={ui.primary}>
                  保存
                </button>
                <a href="/transactions">キャンセル</a>
              </div>
            </form>
          </>
        )}
      </section>
    </Layout>
  );
}
