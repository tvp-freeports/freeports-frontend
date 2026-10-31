import { hashChunks, isHash } from "./Hash";

describe("hashChunks", () => {
  it("cuts groups of eight, the last one shorter", () => {
    expect(hashChunks("0123456789abcdefXY")).toEqual(["01234567", "89abcdef", "XY"]);
    expect(hashChunks("")).toEqual([]);
  });
});

describe("isHash", () => {
  it("takes 40 hexadecimal characters or more, in either case", () => {
    expect(isHash("a".repeat(64))).toBe(true);
    expect(isHash("EF313D5D4B6FC4CC161A2C6B5E7F3B2388FC868A")).toBe(true);
    expect(isHash("a".repeat(39))).toBe(false);
    expect(isHash("v0.1.0")).toBe(false);
    expect(isHash(42)).toBe(false);
  });
});
