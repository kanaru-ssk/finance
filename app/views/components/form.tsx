import type { Child } from "hono/jsx";
import type { FieldErrors, FormValues } from "../../lib/validation.ts";

export type FormState = { values?: FormValues; errors?: FieldErrors };

export function FormAlert({ errors }: { errors?: FieldErrors }) {
  const message = errors?._form;
  if (!message && !(errors && Object.keys(errors).length > 0)) return null;
  return <div class="alert">{message ?? "入力内容を確認してください"}</div>;
}

export function FieldError({ message }: { message?: string }) {
  return message ? <span class="error">{message}</span> : null;
}

type InputProps = {
  label: string;
  name: string;
  value?: string | number | null;
  error?: string;
  type?: string;
  required?: boolean;
  placeholder?: string;
  inputmode?: "numeric" | "text";
  maxlength?: number;
};

export function Input({ label, name, value, error, type = "text", ...rest }: InputProps) {
  return (
    <label>
      {label}
      <input
        type={type}
        name={name}
        value={value ?? ""}
        aria-invalid={error ? "true" : undefined}
        {...rest}
      />
      <FieldError message={error} />
    </label>
  );
}

type Option = { id: number; name: string; disabled_at?: number | null };

type SelectProps = {
  label: string;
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
    <label>
      {label}
      <select name={name} required={required} aria-invalid={error ? "true" : undefined}>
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

/** JavaScript を使わずに確認を挟む削除ボタン */
export function DeleteButton({ action, children }: { action: string; children?: Child }) {
  return (
    <details class="confirm">
      <summary>削除</summary>
      <form method="post" action={action}>
        <span class="small">{children ?? "削除しますか？"}</span>
        <button type="submit" class="danger">
          削除する
        </button>
      </form>
    </details>
  );
}
