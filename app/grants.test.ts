import type { GrantsView } from "~/api/types";
import {
  countsOf,
  coverageRatio,
  grantVerdict,
  groupedFingerprint,
  identityColours,
  initials,
  pageUrl,
  pivot,
  tree,
  verdictOf,
  vouchersOf,
  worst,
} from "./grants";
import tiny from "./testing/grants-tiny.json";

// The backend's `tiny` fixture: freeports-validate-qt's model in which every state occurs.
const model = tiny as unknown as GrantsView;
const grant = (contributor: string, path: string) => model.grants.find((g) => g.contributor === contributor && g.path === path)!;

describe("verdicts", () => {
  it("reads every word of the model as one of four verdicts", () => {
    expect(verdictOf("current")).toBe("holds");
    expect(verdictOf("changed")).toBe("fails");
    expect(verdictOf("revoked")).toBe("fails");
    expect(verdictOf("expired")).toBe("warning");
    expect(verdictOf("unreachable")).toBe("unknown");
    expect(verdictOf("something new")).toBeNull();
  });

  it("holds only on a current file in a counted document under a current adoption", () => {
    expect(grantVerdict(grant("Alice Example", "tests/formats/ALPHA-EN24/out/funds.csv"))).toBe("holds");
    expect(grantVerdict(grant("Bob Example", "tests/formats/BETA-IT24/out/funds.csv"))).toBe("fails"); // changed
    expect(grantVerdict(grant("Bob Example", "tests/formats/BETA-IT24/out/obsolete.csv"))).toBe("fails"); // missing
    expect(grantVerdict(grant("Dave Example", "tests/formats/ALPHA-EN24/out/funds.csv"))).toBe("fails"); // invalid signature
    expect(grantVerdict(grant("Erin Example", "tests/formats/ALPHA-EN24/out/funds_assets.csv"))).toBe("fails"); // stale
  });

  it("takes the worst, a warning only alone, nothing as no verdict", () => {
    expect(worst(["holds", "unknown", "warning"])).toBe("unknown");
    expect(worst(["holds", "fails"])).toBe("fails");
    expect(worst(["warning"])).toBe("warning");
    expect(worst([])).toBeNull();
  });
});

describe("identity", () => {
  it("gives each name the colour of its sorted position", () => {
    const colours = identityColours(["Bob", "Alice", "Bob"]);
    expect([...colours.keys()]).toEqual(["Alice", "Bob"]);
    expect(colours.get("Alice")).toBe("#4e79a7");
  });

  it("writes initials, skipping a methodology's minor words", () => {
    expect(initials("Ada Lovelace")).toBe("AL");
    expect(initials("agreement and good faith", { skipMinor: true })).toBe("AG");
  });

  it("groups a fingerprint by four", () => {
    expect(groupedFingerprint("114029BD9102A349")).toBe("1140 29BD 9102 A349");
  });

  it("links a Sphinx source to its rendered page", () => {
    expect(pageUrl("https://docs.freeports.org/en/stable/_sources/validation/methodologies/basic_check.rst.txt")).toBe(
      "https://docs.freeports.org/en/stable/validation/methodologies/basic_check.html",
    );
    expect(pageUrl("https://example.org/page.txt")).toBe("https://example.org/page.txt");
    expect(pageUrl(null)).toBeNull();
  });
});

describe("pivot", () => {
  it("groups by two dimensions and lists every grant once", () => {
    const groups = pivot(model, "methodology", "contributor");
    expect(groups.map((g) => g.label)).toEqual(["agreement and good faith", "basic check", "golden standard", "remote review"]);
    const basic = groups[1];
    expect(basic.children.map((c) => c.label)).toEqual(["Alice Example", "Bob Example", "Dave Example", "Erin Example", "Hank Example"]);
    expect(groups.flatMap((g) => g.children.flatMap((c) => c.grants))).toHaveLength(model.grants.length);
  });

  it("counts by verdict", () => {
    expect(countsOf(model.grants)).toEqual({ holds: 7, fails: 7, unknown: 0 });
  });

  it("keeps only what does not hold, or what matches a text", () => {
    const problems = pivot(model, "contributor", "file", { onlyProblems: true }).flatMap((g) => g.grants);
    expect(problems.every((g) => grantVerdict(g) !== "holds" || g.in_scope === false)).toBe(true);
    expect(pivot(model, "file", "contributor", { text: "claim" }).map((g) => g.label)).toEqual(["docs/claim.md"]);
  });

  it("refuses one dimension twice", () => {
    expect(() => pivot(model, "file", "file")).toThrow();
  });
});

describe("coverageRatio", () => {
  it("is granted over candidates, and nothing without a candidate", () => {
    expect(coverageRatio({ candidates: 4, granted: 1 })).toBe(0.25);
    expect(coverageRatio({ candidates: 0, granted: 0 })).toBeNull();
  });
});

describe("a place in the part", () => {
  it("is no address to link to", () => {
    expect(pageUrl("run.json › methodologies › run_production")).toBeNull();
    expect(pageUrl("https://docs.example.org/a.html")).toBe("https://docs.example.org/a.html");
  });
});

describe("tree", () => {
  it("puts files in folders, folders first, with every grant below each node", () => {
    const root = tree(model);
    expect(root.children.map((c) => c.name)).toEqual(["docs", "tests"]);
    expect(root.grants).toHaveLength(model.grants.length);
  });

  it("marks the files a methodology covers and nobody granted", () => {
    const root = tree(model);
    const ungranted = model.methodologies.flatMap((m) => m.candidates ?? []).filter((p) => !model.grants.some((g) => g.path === p));
    expect(root.candidates).toBe(new Set(ungranted).size);
  });
});

describe("from a format to who vouches for it", () => {
  it("names each contributor once, with the worst verdict of their grants on the format", () => {
    expect(vouchersOf(model, "ALPHA-EN24")).toEqual([
      { name: "Alice Example", verdict: "holds", grants: 2 },
      { name: "Carol Example", verdict: "fails", grants: 1 },
      { name: "Dave Example", verdict: "fails", grants: 1 },
      { name: "Erin Example", verdict: "fails", grants: 1 },
    ]);
    expect(vouchersOf(model, "NONE")).toEqual([]);
  });
});
