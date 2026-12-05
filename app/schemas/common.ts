import { z } from "zod";

export const idSchema = z.coerce.number().int().positive();

export const dateSchema = z.iso.date({ error: "日付を正しく入力してください" });

export const monthSchema = z.string().regex(/^\d{4}-(0[1-9]|1[0-2])$/);

export const yearSchema = z.coerce.number().int().min(1900).max(9999);

export const nameSchema = z
  .string({ error: "名前を入力してください" })
  .trim()
  .min(1, "名前を入力してください")
  .max(50, "名前は50文字以内で入力してください");

export const memoSchema = z
  .string()
  .trim()
  .max(200, "メモは200文字以内で入力してください")
  .optional()
  .transform((v) => (v ? v : null));

const MAX_AMOUNT = 1_000_000_000_000;

/** "1,234" や全角数字も受け付ける整数の金額 */
function amount(message: string) {
  return z.preprocess(
    (v) =>
      typeof v === "string"
        ? v
            .replace(/[０-９－]/g, (c) =>
              c === "－" ? "-" : String.fromCharCode(c.charCodeAt(0) - 0xfee0),
            )
            .replace(/[,，\s¥￥円]/g, "")
        : v,
    z
      .string({ error: message })
      .regex(/^-?\d+$/, message)
      .transform(Number)
      .pipe(
        z
          .number()
          .int(message)
          .min(-MAX_AMOUNT, "金額が大きすぎます")
          .max(MAX_AMOUNT, "金額が大きすぎます"),
      ),
  );
}

/** 1 以上の金額 (符号は別の項目で決める) */
export const positiveAmountSchema = amount("金額は1以上の整数で入力してください").pipe(
  z.number().positive("金額は1以上の整数で入力してください"),
);

/** 残高 (負債ならマイナス) */
export const balanceSchema = amount("残高は整数で入力してください");

export const selectIdSchema = (message: string) =>
  z.coerce.number({ error: message }).int(message).positive(message);
