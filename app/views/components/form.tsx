import type { Child } from "hono/jsx";
import type { FieldErrors, FormValues } from "../../lib/validation.ts";
import { Button } from "./button.tsx";
import ui from "./ui.module.css";
import styles from "./form.module.css";

export type FormState = { values?: FormValues; errors?: FieldErrors };

export function FormAlert({ errors }: { errors?: FieldErrors }) {
  const message = errors?._form;
  if (!message && !(errors && Object.keys(errors).length > 0)) return null;
  return <div class={styles.alert}>{message ?? "入力内容を確認してください"}</div>;
}

export function FieldError({ message }: { message?: string }) {
  return message ? <span class={styles.error}>{message}</span> : null;
}

type TextInputProps = {
  name: string;
  value?: string | number | null;
  /** 入力エラーがあるとき true (枠を赤くする) */
  invalid?: boolean;
  type?: string;
  required?: boolean;
  placeholder?: string;
  inputmode?: "numeric" | "text";
  maxlength?: number;
  /** ラベルを付けないときの読み上げ */
  "aria-label"?: string;
};

/** ラベルなしの入力欄。ラベル付きは Input を使う */
export function TextInput({ name, value, invalid, type = "text", ...rest }: TextInputProps) {
  return (
    <input
      class={styles.control}
      type={type}
      name={name}
      value={value ?? ""}
      aria-invalid={invalid ? "true" : undefined}
      {...rest}
    />
  );
}

type InputProps = Omit<TextInputProps, "invalid" | "aria-label"> & {
  label: Child;
  error?: string;
};

export function Input({ label, error, ...rest }: InputProps) {
  return (
    <label class={styles.field}>
      {label}
      <TextInput invalid={!!error} {...rest} />
      <FieldError message={error} />
    </label>
  );
}

type Option = { id: number; name: string; disabled_at?: number | null };

type SelectProps = {
  label: Child;
  name: string;
  options: Option[];
  value?: string | number | null;
  error?: string;
  placeholder?: string;
  required?: boolean;
};

/** 無効な選択肢は、現在選ばれているときだけ表示する */
export function Select({ label, name, options, value, error, placeholder, required }: SelectProps) {
  const selected = value === undefined || value === null ? "" : String(value);
  const visible = options.filter((o) => !o.disabled_at || String(o.id) === selected);
  return (
    <label class={styles.field}>
      {label}
      <select
        class={styles.control}
        name={name}
        required={required}
        aria-invalid={error ? "true" : undefined}
      >
        {placeholder !== undefined && <option value="">{placeholder}</option>}
        {visible.map((o) => (
          <option value={String(o.id)} selected={String(o.id) === selected}>
            {o.disabled_at ? `${o.name} (無効)` : o.name}
          </option>
        ))}
      </select>
      <FieldError message={error} />
    </label>
  );
}

export function Radio({
  name,
  value,
  checked,
  children,
}: {
  name: string;
  value: string;
  checked?: boolean;
  children: Child;
}) {
  return (
    <label class={styles.radio}>
      <input type="radio" name={name} value={value} checked={checked} />
      {children}
    </label>
  );
}

/** JavaScript を使わずに確認を挟む削除ボタン。label は開く前の表示 (読み上げは「削除」) */
export function DeleteButton({
  action,
  label,
  children,
}: {
  action: string;
  label?: string;
  children?: Child;
}) {
  return (
    <details class={styles.confirm}>
      <summary aria-label={label ? "削除" : undefined}>{label ?? "削除"}</summary>
      <form method="post" action={action}>
        <span class={ui.small}>{children ?? "削除しますか？"}</span>
        <Button variant="danger">削除する</Button>
      </form>
    </details>
  );
}
