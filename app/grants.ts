// What the Accountability page derives from a part's grants (`/grants/{part}`), without adding a
// fact of its own: the states are those `freeports-validate collect` recorded, combined the way a
// reader has to take them — the same rules as freeports-validate-qt (`model/derive.py`), so the
// two show one vocabulary (docs/profiles-and-views.md § Accountability).

import type { GrantsView } from "~/api/types";

export type Grant = GrantsView["grants"][number];
export type Contributor = GrantsView["contributors"][number];
export type Methodology = GrantsView["methodologies"][number];

/** `holds`, `fails` (does not hold), `unknown` (could not be looked at), and `warning` for what
 *  is reported and never counted. */
export type Verdict = "holds" | "fails" | "unknown" | "warning";

/** Most serious first. */
const RANK: Record<Verdict, number> = { fails: 0, unknown: 1, warning: 2, holds: 3 };

/** A word of the model (`current`, `valid`, `expired`, …) as one of the four verdicts. */
export function verdictOf(word: string | null | undefined): Verdict | null {
  switch (word) {
    case "passing":
    case "current":
    case "valid":
    case "holds":
    case "resolved":
      return "holds";
    case "failing":
    case "changed":
    case "missing":
    case "invalid":
    case "stale":
    case "revoked":
    case "unresolved":
    case "unsigned":
    case "fails":
      return "fails";
    case "expired":
    case "warning":
      return "warning";
    case "unknown":
    case "unreachable":
    case "unverified":
    case "inconclusive":
      return "unknown";
    default:
      return null;
  }
}

export function contributorOf(model: GrantsView, document: string): Contributor | undefined {
  return model.contributors.find((c) => c.document === document);
}

function adoptionOf(model: GrantsView, methodology: string, document: string) {
  return model.methodologies.find((m) => m.name === methodology)?.adoptions.find((a) => a.document === document);
}

/** One grant as a reader must take it: it holds only on what says so — a current file, a counted
 *  document, an adoption of the current text. */
export function grantVerdict(model: GrantsView, grant: Grant): Verdict {
  const document = contributorOf(model, grant.document);
  const adoption = adoptionOf(model, grant.methodology, grant.document);
  if (grant.state !== "current") return "fails";
  if (document && !document.counted) return "fails";
  if (adoption?.state === "changed") return "fails";
  if (!document || !adoption || adoption.state !== "current") return "unknown";
  return "holds";
}

/** The worst of `verdicts`; `null` for none, which is not a pass. */
export function worst(verdicts: Verdict[]): Verdict | null {
  let found: Verdict | null = null;
  for (const v of verdicts) if (v !== "warning" && (found === null || RANK[v] < RANK[found])) found = v;
  return found ?? (verdicts.length ? "warning" : null);
}

/** How many grants hold, fail and could not be looked at: what a count bar draws. */
export interface Counts {
  holds: number;
  fails: number;
  unknown: number;
}

export function countsOf(model: GrantsView, grants: Grant[]): Counts {
  const counts: Counts = { holds: 0, fails: 0, unknown: 0 };
  for (const g of grants) {
    const v = grantVerdict(model, g);
    if (v !== "warning") counts[v] += 1;
  }
  return counts;
}

/** The colours of contributors and methodologies, freeports-validate-qt's: each name keeps its
 *  colour as long as nobody is added before it in sorted order. */
export const IDENTITY_COLOURS = [
  "#4e79a7",
  "#b07aa1",
  "#9c755f",
  "#3f8fc4",
  "#7e57c2",
  "#d4729b",
  "#607d8b",
  "#5c6bc0",
  "#8d6e63",
  "#26838f",
] as const;

export function identityColours(names: Iterable<string>): Map<string, string> {
  const sorted = [...new Set(names)].sort();
  return new Map(sorted.map((name, i) => [name, IDENTITY_COLOURS[i % IDENTITY_COLOURS.length]]));
}

const MINOR = new Set(["and", "of", "the", "a", "in", "for"]);

/** "Ada Lovelace" → "AL"; for a methodology the minor words are skipped ("golden standard" → "GS"). */
export function initials(name: string, { skipMinor = false } = {}): string {
  return name
    .split(/\s+/)
    .filter((w) => w && !(skipMinor && MINOR.has(w.toLowerCase())))
    .map((w) => w[0])
    .slice(0, 2)
    .join("")
    .toUpperCase();
}

/** A key's fingerprint in groups of four, as gpg prints it. */
export function groupedFingerprint(fingerprint: string): string {
  return fingerprint.replace(/\s+/g, "").match(/.{1,4}/g)?.join(" ") ?? "";
}

/** A published methodology page as its rendered page: Sphinx publishes the source of
 *  `x.rst` at `_sources/x.rst.txt` and the page at `x.html`. Anything else is linked as it is. */
export function pageUrl(uri: string | null | undefined): string | null {
  if (!uri) return null;
  const match = uri.match(/^(https?:\/\/.+)\/_sources\/(.+)\.(rst|md)\.txt$/);
  return match ? `${match[1]}/${match[2]}.html` : uri;
}

// --- the pivot ----------------------------------------------------------------------------------

export type Dimension = "methodology" | "contributor" | "file";
export const DIMENSIONS: Dimension[] = ["methodology", "contributor", "file"];

const read: Record<Dimension, (g: Grant) => string> = {
  methodology: (g) => g.methodology,
  contributor: (g) => g.contributor,
  file: (g) => g.path,
};

export interface Group {
  label: string;
  kind: Dimension;
  counts: Counts;
  grants: Grant[];
  /** Under the first dimension: the groups of the second. Under the second: none. */
  children: Group[];
}

/** The grants grouped by `first` then `second`; each second-level group lists its grants, shown
 *  under the remaining dimension. `onlyProblems` keeps what does not hold and what is outside its
 *  methodology's declared paths; `text` keeps what any dimension contains. */
export function pivot(
  model: GrantsView,
  first: Dimension,
  second: Dimension,
  { onlyProblems = false, text = "" }: { onlyProblems?: boolean; text?: string } = {},
): Group[] {
  if (first === second) throw new Error(`two different dimensions: ${first}, ${second}`);
  const needle = text.toLowerCase();
  const grants = model.grants.filter(
    (g) =>
      (!onlyProblems || grantVerdict(model, g) !== "holds" || g.in_scope === false) &&
      (!needle || DIMENSIONS.some((d) => read[d](g).toLowerCase().includes(needle))),
  );
  const group = (list: Grant[], kind: Dimension): [string, Grant[]][] => {
    const by = new Map<string, Grant[]>();
    for (const g of list) by.set(read[kind](g), [...(by.get(read[kind](g)) ?? []), g]);
    return [...by.entries()].sort(([a], [b]) => (a < b ? -1 : a > b ? 1 : 0));
  };
  return group(grants, first).map(([label, list]) => ({
    label,
    kind: first,
    counts: countsOf(model, list),
    grants: list,
    children: group(list, second).map(([label2, list2]) => ({
      label: label2,
      kind: second,
      counts: countsOf(model, list2),
      grants: list2,
      children: [],
    })),
  }));
}

// --- the repository tree ------------------------------------------------------------------------

export interface TreeNode {
  name: string;
  /** Relative to the part's root; `""` for the root. */
  path: string;
  /** A folder has children; a file has none. */
  children: TreeNode[];
  /** The grants of this file, or of every file below this folder. */
  grants: Grant[];
  counts: Counts;
  /** Files covered by a methodology's declared paths, granted by nobody below this node. */
  candidates: number;
  /** A file nobody granted, though a methodology covers it. */
  candidate: boolean;
}

/** Every granted file and every candidate, in folders. A candidate is a file some methodology's
 *  declared paths cover that no grant names. */
export function tree(model: GrantsView): TreeNode {
  const root: TreeNode = { name: "", path: "", children: [], grants: [], counts: zero(), candidates: 0, candidate: false };
  const granted = new Set(model.grants.map((g) => g.path));
  const node = (path: string): TreeNode => {
    let at = root;
    const parts = path.split("/");
    parts.forEach((name, i) => {
      const sub = parts.slice(0, i + 1).join("/");
      let next = at.children.find((c) => c.name === name);
      if (!next) {
        next = { name, path: sub, children: [], grants: [], counts: zero(), candidates: 0, candidate: false };
        at.children.push(next);
      }
      at = next;
    });
    return at;
  };
  for (const g of model.grants) node(g.path).grants.push(g);
  for (const m of model.methodologies) {
    for (const path of m.candidates ?? []) if (!granted.has(path)) node(path).candidate = true;
  }
  const settle = (n: TreeNode) => {
    n.children.sort((a, b) => {
      const folder = Number(b.children.length > 0) - Number(a.children.length > 0);
      return folder || (a.name < b.name ? -1 : a.name > b.name ? 1 : 0);
    });
    for (const c of n.children) settle(c);
    if (n.children.length) {
      n.grants = n.children.flatMap((c) => c.grants);
      n.candidates = n.children.reduce((sum, c) => sum + c.candidates, 0);
    } else {
      n.candidates = n.candidate ? 1 : 0;
    }
    n.counts = countsOf(model, n.grants);
  };
  settle(root);
  return root;
}

function zero(): Counts {
  return { holds: 0, fails: 0, unknown: 0 };
}

// --- from a figure to the people behind its format ----------------------------------------------

/** The grants on a format's reference outputs and page fixtures (`tests/formats/<format>/…` of a
 *  formats repository): who vouches for how a report of that format is read. */
export function grantsOfFormat(model: GrantsView, format: string): Grant[] {
  const prefix = `tests/formats/${format}/`;
  return model.grants.filter((g) => g.path.startsWith(prefix));
}

/** Who vouches for a format: each contributor once, with the verdict of their grants on it. */
export function vouchersOf(model: GrantsView, format: string): { name: string; verdict: Verdict; grants: number }[] {
  const by = new Map<string, Verdict[]>();
  for (const g of grantsOfFormat(model, format)) by.set(g.contributor, [...(by.get(g.contributor) ?? []), grantVerdict(model, g)]);
  return [...by.entries()]
    .sort(([a], [b]) => (a < b ? -1 : 1))
    .map(([name, verdicts]) => ({ name, verdict: worst(verdicts) ?? "unknown", grants: verdicts.length }));
}
