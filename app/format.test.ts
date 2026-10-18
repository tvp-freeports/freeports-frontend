import { formatAmount, formatCompact, formatCount, formatPct } from "./format";

describe("formatPct", () => {
  it.each([
    [null, "—"],
    [undefined, "—"],
    [Number.NaN, "—"],
    [0, "0 %"],
    [0.18037426858404976, "18.0 %"],
    [0.0375, "3.75 %"],
    [0.017821782, "1.78 %"],
    [0.0025, "0.25 %"],
    [0.000123, "0.012 %"],
    [0.003, "0.30 %"],
    [1, "100.0 %"],
  ])("%s → %s", (fraction, expected) => {
    expect(formatPct(fraction)).toBe(expected);
  });
});

describe("formatAmount", () => {
  it.each([
    [null, undefined, "—"],
    [125308585, undefined, "125,308,585"],
    [125308585, "EUR", "125,308,585 EUR"],
    [0, "EUR", "0 EUR"],
    [12.5, undefined, "12.50"],
    [-4000, "USD", "-4,000 USD"],
  ])("%s %s → %s", (value, currency, expected) => {
    expect(formatAmount(value, currency)).toBe(expected);
  });
});

describe("formatCompact", () => {
  it.each([
    [null, undefined, "—"],
    [950, undefined, "950"],
    [34900, "EUR", "34.9 k EUR"],
    [125308585, "EUR", "125 M EUR"],
    [3765921540, undefined, "3.77 bn"],
    [1500000, undefined, "1.50 M"],
  ])("%s %s → %s", (value, currency, expected) => {
    expect(formatCompact(value, currency)).toBe(expected);
  });
});

describe("formatCount", () => {
  it("groups thousands", () => expect(formatCount(7396)).toBe("7,396"));
  it("shows a dash for unknown", () => expect(formatCount(null)).toBe("—"));
});
