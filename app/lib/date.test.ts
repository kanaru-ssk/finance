import { describe, expect, it } from "vite-plus/test";
import { addDays, addMonths, monthEnd, monthRange, today } from "./date.ts";

describe("date", () => {
  it("addDays は月・年をまたいで日付をずらす", () => {
    expect(addDays("2026-03-01", -1)).toBe("2026-02-28");
    expect(addDays("2026-12-31", 1)).toBe("2027-01-01");
  });

  it("月の計算", () => {
    expect(monthEnd("2028-02")).toBe("2028-02-29");
    expect(monthEnd("2026-12")).toBe("2026-12-31");
    expect(addMonths("2026-12", 1)).toBe("2027-01");
    expect(addMonths("2026-01", -1)).toBe("2025-12");
    expect(monthRange("2026-11", "2027-02")).toEqual(["2026-11", "2026-12", "2027-01", "2027-02"]);
  });

  it("今日は日本時間", () => {
    expect(today(new Date("2026-12-31T15:00:00Z"))).toBe("2027-01-01");
    expect(today(new Date("2026-12-31T14:59:59Z"))).toBe("2026-12-31");
  });
});
