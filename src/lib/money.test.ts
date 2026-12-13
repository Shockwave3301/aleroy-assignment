import { describe, expect, it } from "vitest";
import { formatNanoUsd, parseUsdToNano, sumNano } from "./money";

describe("formatNanoUsd", () => {
  it("formats dollars and cents", () => {
    expect(formatNanoUsd("1840250000000")).toBe("$1,840.25");
    expect(formatNanoUsd("1000000000")).toBe("$1.00");
    expect(formatNanoUsd("0")).toBe("$0.00");
  });

  it("rounds half up to the cent", () => {
    expect(formatNanoUsd("2412861937000")).toBe("$2,412.86");
    expect(formatNanoUsd("5000000")).toBe("$0.01");
    expect(formatNanoUsd("1995000000")).toBe("$2.00");
  });

  it("does not show a non-zero amount as zero", () => {
    expect(formatNanoUsd("448000")).toBe("<$0.01");
  });

  it("keeps precision above the safe integer range", () => {
    expect(formatNanoUsd("90071992547409930000000")).toBe("$90,071,992,547,409.93");
  });
});

describe("parseUsdToNano", () => {
  it("parses dollars and cents", () => {
    expect(parseUsdToNano("500")).toBe("500000000000");
    expect(parseUsdToNano("0.5")).toBe("500000000");
    expect(parseUsdToNano(" 12.30 ")).toBe("12300000000");
  });

  it("accepts a dollar sign and grouping commas", () => {
    expect(parseUsdToNano("1,000")).toBe("1000000000000");
    expect(parseUsdToNano("$1,250.50")).toBe("1250500000000");
  });

  it("reads back what formatNanoUsd shows", () => {
    expect(parseUsdToNano(formatNanoUsd("100000000000000"))).toBe("100000000000000");
  });

  it("keeps precision above the safe integer range", () => {
    expect(parseUsdToNano("90071992547409.93")).toBe("90071992547409930000000");
  });

  it("rejects text that is not an amount in whole cents", () => {
    for (const input of ["", "1.005", "1,0,0", "1000,000", "-5", "12.", ".5", "abc", "1e3"]) {
      expect(parseUsdToNano(input)).toBeNull();
    }
  });
});

describe("sumNano", () => {
  it("adds without floating point", () => {
    expect(sumNano(["100000000", "200000000"])).toBe("300000000");
    expect(sumNano([])).toBe("0");
  });
});
