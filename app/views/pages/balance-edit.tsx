import type { Snapshot } from "../../lib/balance.ts";
import type { Master } from "../../repositories/masters.ts";
import { Amount } from "../components/amount.tsx";
import { Button } from "../components/button.tsx";
import { DeleteButton, FormAlert, type FormState, Input } from "../components/form.tsx";
import { Layout } from "../layout.tsx";
import ui from "../components/ui.module.css";
import styles from "./balance-edit.module.css";

type Props = {
  account: Master;
  date: string;
  /** その日の記録 */
  record?: Snapshot & { id: number };
  /** その日の記録を除き、直前の記録と取引から計算した残高 */
  calculated: number;
  form: FormState;
};

/** 1つの口座・日付の残高の記録・編集・削除 */
export function BalanceEditPage({ account, date, record, calculated, form }: Props) {
  const errors = form.errors ?? {};
  return (
    <Layout title="残高を編集" path="/balances">
      <h1>残高を編集</h1>
      <section class={ui.card}>
        <dl class={`${ui.stats} ${styles.summary}`}>
          <div>
            <dt class={ui.statLabel}>口座</dt>
            <dd class={ui.statValue}>
              {account.name}
              {account.disabled_at && <span class={ui.badge}>無効</span>}
            </dd>
          </div>
          <div>
            <dt class={ui.statLabel}>日付</dt>
            <dd class={ui.statValue}>{date}</dd>
          </div>
          <div>
            <dt class={ui.statLabel}>直前の記録と取引から計算した残高</dt>
            <dd class={ui.statValue}>
              <Amount value={calculated} sign />
            </dd>
          </div>
        </dl>
        <p class={`${ui.muted} ${ui.small}`}>
          その日の取引を反映した日末の残高を記録します。取引の積み上げと食い違う場合は記録した残高が優先されます。
          {record ? "この日の記録があります。" : "この日の記録はありません。"}
        </p>
        {account.disabled_at ? (
          <p class={ui.muted}>無効な口座には記録できません。</p>
        ) : (
          <>
            <FormAlert errors={errors} />
            <form method="post" action="/balances" class={ui.stacked}>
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
              <div class={ui.actions}>
                <Button variant="primary">保存</Button>
                <Button href="/balances">キャンセル</Button>
              </div>
            </form>
          </>
        )}
        {record && (
          <div class={ui.actions} style="margin-top: 16px">
            <DeleteButton action={`/balances/${record.id}/delete`}>
              この日の記録を削除しますか？
            </DeleteButton>
          </div>
        )}
        {account.disabled_at && <a href="/balances">戻る</a>}
      </section>
    </Layout>
  );
}
