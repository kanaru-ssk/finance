import { listMasters } from "../../../../models/master/repository.ts";
import type { AppContext } from "../../../factory.ts";
import { type MasterFormState, SettingsPage } from "../../../views/pages/settings.tsx";

export const DUPLICATE = "同じ名前がすでに登録されています";

export async function renderSettings(c: AppContext, form?: MasterFormState) {
  const userId = c.var.user.id;
  const [accounts, categories] = await Promise.all([
    listMasters(c.env.DB, "accounts", userId),
    listMasters(c.env.DB, "categories", userId),
  ]);
  return <SettingsPage accounts={accounts} categories={categories} form={form} />;
}
