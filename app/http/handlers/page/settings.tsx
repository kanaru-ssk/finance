import { defineHandler } from "../../factory.ts";
import { renderSettings } from "./master/shared.tsx";

/** GET /settings */
export const settingsHandler = defineHandler((c) => renderSettings(c));
