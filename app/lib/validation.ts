import type { Context } from "hono";
import { z } from "zod";

export type FieldErrors = Record<string, string | undefined>;
export type FormValues = Record<string, string>;

export type FormResult<T> =
  | { success: true; data: T; values: FormValues }
  | { success: false; errors: FieldErrors; values: FormValues };

type FormInput = Record<string, string | File | (string | File)[]>;

/**
 * defineHandler の form に渡す検証。失敗しても 400 にせず、
 * 再表示用の入力値とフィールドごとのエラーをハンドラーに渡す
 */
export function form<S extends z.ZodType>(schema: S) {
  return (input: FormInput): FormResult<z.output<S>> => {
    const values: FormValues = {};
    for (const [key, value] of Object.entries(input)) {
      // 同じ名前が複数あれば最後の値を使う
      const last = Array.isArray(value) ? value.at(-1) : value;
      if (typeof last === "string") values[key] = last;
    }
    const result = schema.safeParse(values);
    if (result.success) {
      return { success: true, data: result.data, values };
    }
    return { success: false, errors: toFieldErrors(result.error), values };
  };
}

/** defineHandler の param・query に渡す検証。失敗したら 404 を返す */
export function orNotFound<S extends z.ZodType>(schema: S) {
  return async (input: unknown, c: Context): Promise<z.output<S> | Response> => {
    const result = schema.safeParse(input);
    return result.success ? result.data : c.notFound();
  };
}

export function toFieldErrors(error: z.ZodError): FieldErrors {
  const errors: FieldErrors = {};
  for (const issue of error.issues) {
    const key = issue.path.length > 0 ? issue.path.join(".") : "_form";
    errors[key] ??= issue.message;
  }
  return errors;
}

/** クエリ文字列などを検証し、失敗したら undefined */
export function parseOrUndefined<S extends z.ZodType>(
  schema: S,
  value: unknown,
): z.output<S> | undefined {
  const result = schema.safeParse(value);
  return result.success ? result.data : undefined;
}
