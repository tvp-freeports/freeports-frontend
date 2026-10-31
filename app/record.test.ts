import { fingerprintRows, humanize, isFingerprints, tableColumns, verdictTone } from "./record";

describe("humanize", () => {
  it("reads underscores as spaces", () => {
    expect(humanize("validation_sha256")).toBe("validation sha256");
    expect(humanize("schema")).toBe("schema");
  });
});

describe("isFingerprints", () => {
  it("recognises exactly a declared/computed pair", () => {
    expect(isFingerprints({ declared: {}, computed: {} })).toBe(true);
    expect(isFingerprints({ declared: {} })).toBe(false);
    expect(isFingerprints({ declared: {}, computed: {}, other: 1 })).toBe(false);
    expect(isFingerprints(["declared", "computed"])).toBe(false);
  });
});

describe("fingerprintRows", () => {
  it("compares each group, sorted by name", () => {
    expect(fingerprintRows({ declared: { lists: "b", companies: "a" }, computed: { companies: "a", lists: "c" } })).toEqual([
      { group: "companies", declared: "a", computed: "a", same: true },
      { group: "lists", declared: "b", computed: "c", same: false },
    ]);
  });

  it("keeps a group present on one side only, never as the same", () => {
    expect(fingerprintRows({ declared: null, computed: { core: "x" } })).toEqual([
      { group: "core", declared: null, computed: "x", same: false },
    ]);
  });
});

describe("tableColumns", () => {
  it("takes every key of rows of scalars, in first-seen order", () => {
    expect(tableColumns([{ name: "R1", size: 1 }, { name: "R2", status: "read" }])).toEqual(["name", "size", "status"]);
  });

  it("refuses an empty array, scalars and nested values", () => {
    expect(tableColumns([])).toBeNull();
    expect(tableColumns(["L1", "L2"])).toBeNull();
    expect(tableColumns([{ documents: [] }])).toBeNull();
  });
});

describe("verdictTone", () => {
  it("colours the recorded outcomes", () => {
    expect(verdictTone("status", "succeeded")).toBe("ok");
    expect(verdictTone("status", "skipped")).toBe("warn");
    expect(verdictTone("verdict", "outputs_differ")).toBe("critical");
    expect(verdictTone("verdict", "something new")).toBe("neutral");
  });

  it("leaves other fields alone", () => {
    expect(verdictTone("format", "succeeded")).toBeNull();
    expect(verdictTone("status", null)).toBeNull();
  });
});
