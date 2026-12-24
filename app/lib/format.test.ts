import { describe, expect, it } from "vite-plus/test";
import { formatCompactYen, formatYen } from "./format.ts";

describe("format", () => {
  it("formatYen は符号を ¥ の前に付ける", () => {
    expect(formatYen(1234567)).toBe("¥1,234,567");
    expect(formatYen(-500)).toBe("-¥500");
    expect(formatYen(0)).toBe("¥0");
  });

  it("formatCompactYen は万・億で短くする", () => {
    expect(formatCompactYen(9_999)).toBe("9,999");
    expect(formatCompactYen(12_345)).toBe("1.2万");
    expect(formatCompactYen(-50_000)).toBe("-5万");
    expect(formatCompactYen(150_000_000)).toBe("1.5億");
  });

  it("formatCompactYen は丸めると 10000万 になる値は億で表す", () => {
    expect(formatCompactYen(99_999_500)).toBe("1億");
    expect(formatCompactYen(-99_999_500)).toBe("-1億");
    expect(formatCompactYen(99_994_999)).toBe("9999.5万");
  });
});
