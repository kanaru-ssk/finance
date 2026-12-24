import type { Master } from "../../../models/master/master.ts";
import { Button } from "../components/button.tsx";
import {
  FieldError,
  FormAlert,
  type FormState,
  Input,
  Radio,
  Select,
} from "../components/form.tsx";
import { Layout } from "../layout.tsx";

type Props = FormState & {
  action: string;
  accounts: Master[];
  categories: Master[];
  /** 編集中の取引の種別 (編集では収入・支出と振替を切り替えられない)。新規なら省略 */
  editing?: "flow" | "transfer";
};

const TITLES = {
  new: "取引を記録",
  flow: "収入・支出を編集",
  transfer: "振替を編集",
} as const;

/** 収入・支出・振替の記録と編集 */
export function TransactionFormPage({
  action,
  accounts,
  categories,
  values = {},
  errors = {},
  editing,
}: Props) {
  const kind = values.kind ?? "expense";
  const title = TITLES[editing ?? "new"];
  // 新規のときは両方の項目を描画し、CSS で出し分ける
  const switchable = editing === undefined;
  const showFlow = editing !== "transfer";
  const showTransfer = editing !== "flow";
  const flowOnly = switchable ? "flow-only" : undefined;
  const transferOnly = switchable ? "transfer-only" : undefined;
  const activeAccounts = accounts.filter((a) => !a.disabled_at).length;
  const activeCategories = categories.filter((c) => !c.disabled_at).length;

  const radio = (value: string, label: string) => (
    <Radio name="kind" value={value} checked={kind === value}>
      {label}
    </Radio>
  );

  return (
    <Layout title={title} path="/transactions">
      <div class="transaction-form-page">
        <h1>{title}</h1>
        <section class="card">
          {switchable && activeAccounts === 0 ? (
            <p>
              先に<a href="/settings#accounts">口座</a>を登録してください。
            </p>
          ) : (
            <>
              <FormAlert errors={errors} />
              <form
                method="post"
                action={action}
                class={switchable ? "stacked switchable" : "stacked"}
              >
                {editing === "transfer" ? (
                  <input type="hidden" name="kind" value="transfer" />
                ) : (
                  <fieldset>
                    {radio("expense", "支出")}
                    {radio("income", "収入")}
                    {switchable && radio("transfer", "振替")}
                  </fieldset>
                )}
                <FieldError message={errors.kind} />
                {showTransfer && (
                  <p class={`note muted small ${transferOnly ?? ""}`}>
                    口座間の資金移動
                    (引き出し・カードの引き落とし・投資口座への入金など)。収支には含まれません。
                  </p>
                )}
                {switchable && activeCategories === 0 && (
                  <p class={`note ${flowOnly ?? ""}`}>
                    収入・支出を記録するには、先に<a href="/settings#categories">カテゴリ</a>
                    を登録してください。
                  </p>
                )}
                {switchable && activeAccounts < 2 && (
                  <p class={`note ${transferOnly ?? ""}`}>
                    振替には<a href="/settings#accounts">口座</a>が2つ以上必要です。
                  </p>
                )}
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
                  label={
                    <>
                      {showFlow && <span class={flowOnly}>口座</span>}
                      {showTransfer && <span class={transferOnly}>振替元 (出金)</span>}
                    </>
                  }
                  name="account_id"
                  options={accounts}
                  value={values.account_id}
                  error={errors.account_id}
                  placeholder="選択してください"
                  required
                />
                {/* 隠れた項目が required だとブラウザが送信を止めるので、切り替えるときは付けない */}
                {showFlow && (
                  <div class={flowOnly}>
                    <Select
                      label="カテゴリ"
                      name="category_id"
                      options={categories}
                      value={values.category_id}
                      error={errors.category_id}
                      placeholder="選択してください"
                      required={!switchable}
                    />
                  </div>
                )}
                {showTransfer && (
                  <div class={transferOnly}>
                    <Select
                      label="振替先 (入金)"
                      name="to_account_id"
                      options={accounts}
                      value={values.to_account_id}
                      error={errors.to_account_id}
                      placeholder="選択してください"
                      required={!switchable}
                    />
                  </div>
                )}
                <Input
                  label="メモ"
                  name="memo"
                  value={values.memo}
                  error={errors.memo}
                  maxlength={200}
                />
                <div class="actions">
                  <Button variant="primary">保存</Button>
                  <Button href="/transactions">キャンセル</Button>
                </div>
              </form>
            </>
          )}
        </section>
      </div>
    </Layout>
  );
}
