import { z } from "zod";
import { nameSchema } from "./common.ts";

/** 口座・カテゴリ共通の名前フォーム */
export const nameFormSchema = z.object({ name: nameSchema });
