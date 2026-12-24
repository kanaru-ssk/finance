import { describe, expect, it } from "vite-plus/test";
import { toCsv } from "./csv.ts";

describe("toCsv", () => {
  it("BOM・CRLF・エスケープ・数式の無害化", () => {
    const csv = toCsv(
      ["a", "b"],
      [
        ["x,y", 'say "hi"'],
        ["=SUM(A1)", -100],
        [null, "改行\nあり"],
      ],
    );
    expect(csv).toBe('﻿a,b\r\n"x,y","say ""hi"""\r\n\'=SUM(A1),-100\r\n,"改行\nあり"\r\n');
  });
});
