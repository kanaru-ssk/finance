import { z } from "zod";
import { nameSchema } from "../../lib/schemas.ts";

/** 口座・カテゴリ共通の名前フォーム */
export const nameFormSchema = z.object({ name: nameSchema });

/** 口座とカテゴリは同じ形のテーブルなので、まとめて扱う */
export type MasterTable = "accounts" | "categories";

export type Master = {
  id: number;
  name: string;
  disabled_at: number | null;
};
