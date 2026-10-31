// How the run record (`run.json`) is laid out on the page without assuming its shape: every field
// is shown, and a few recognised forms — fingerprints, rows, verdicts — get a clearer display.

import type { Tone } from "~/ui/primitives";

export type Scalar = string | number | boolean | null;

export function isScalar(value: unknown): value is Scalar {
  return value === null || ["string", "number", "boolean"].includes(typeof value);
}

export function isObject(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

/** `generated_at` → `generated at`. */
export function humanize(key: string): string {
  return key.replace(/_/g, " ");
}

/** `{declared, computed}`: the fingerprints a component declares and the ones the run computed. */
export function isFingerprints(value: unknown): value is { declared: unknown; computed: unknown } {
  return isObject(value) && Object.keys(value).sort().join() === "computed,declared";
}

export type FingerprintRow = { group: string; declared: Scalar; computed: Scalar; same: boolean };

/** One row per group of either side, in name order; `same` only when both sides hold it equal. */
export function fingerprintRows(fingerprints: { declared: unknown; computed: unknown }): FingerprintRow[] {
  const declared = isObject(fingerprints.declared) ? fingerprints.declared : {};
  const computed = isObject(fingerprints.computed) ? fingerprints.computed : {};
  const groups = [...new Set([...Object.keys(declared), ...Object.keys(computed)])].sort();
  return groups.map((group) => {
    const d = isScalar(declared[group]) ? (declared[group] as Scalar) : null;
    const c = isScalar(computed[group]) ? (computed[group] as Scalar) : null;
    return { group, declared: d, computed: c, same: d !== null && d === c };
  });
}

/** The columns of an array that reads as a table — objects with only scalar values — else `null`. */
export function tableColumns(value: unknown[]): string[] | null {
  if (!value.length || !value.every((row) => isObject(row) && Object.values(row).every(isScalar))) return null;
  return [...new Set(value.flatMap((row) => Object.keys(row as object)))];
}

const TONE_OF: Record<string, Tone> = {
  succeeded: "ok",
  read: "ok",
  identical: "ok",
  inputs_identical: "ok",
  skipped: "warn",
  failed: "critical",
  inputs_differ: "critical",
  outputs_differ: "critical",
};

/** The colour of a recorded verdict or status; `null` for a value that is not one. */
export function verdictTone(key: string, value: Scalar): Tone | null {
  if (typeof value !== "string" || !["status", "verdict"].includes(key)) return null;
  return TONE_OF[value] ?? "neutral";
}
