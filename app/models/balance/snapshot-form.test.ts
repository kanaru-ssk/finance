import { describe, expect, it } from "vite-plus/test";
import { snapshotFormSchema } from "./snapshot-form.ts";

describe("snapshotFormSchema", () => {
  it("残高フォームはマイナスも受け付け、空欄や小数は受け付けない", () => {
    expect(
      snapshotFormSchema.parse({ account_id: "1", date: "2026-12-01", balance: "-5,000" }),
    ).toEqual({ account_id: 1, date: "2026-12-01", balance: -5000 });
    for (const balance of ["", "1.5"]) {
      expect(
        snapshotFormSchema.safeParse({ account_id: "1", date: "2026-12-01", balance }).success,
      ).toBe(false);
    }
  });
});
