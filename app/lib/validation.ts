import { z } from "zod";

export type FieldErrors = Record<string, string | undefined>;
export type FormValues = Record<string, string>;

export type FormResult<T> =
  | { success: true; data: T; values: FormValues }
  | { success: false; errors: FieldErrors; values: FormValues };

/** フォームの値を zod で検証する。失敗時は再表示用に入力値とフィールドごとのエラーを返す */
export async function parseForm<S extends z.ZodType>(
  req: Request | { formData(): Promise<FormData> },
  schema: S,
): Promise<FormResult<z.output<S>>> {
  const formData = await req.formData();
  const values: FormValues = {};
  for (const [key, value] of formData) {
    if (typeof value === "string") values[key] = value;
  }
  const result = schema.safeParse(values);
  if (result.success) {
    return { success: true, data: result.data, values };
  }
  return { success: false, errors: toFieldErrors(result.error), values };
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
