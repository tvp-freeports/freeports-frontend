// Display formatting. The backend never rounds (docs/metrics.md § Precision); rounding happens
// only here, in what is shown, and the exact value stays available in `title` tooltips.

import { locale } from "./i18n";

const DASH = "—";

/** A fraction (0.18 = 18 %) as a percentage, with more decimals the smaller it is. */
export function formatPct(fraction: number | null | undefined): string {
  if (fraction === null || fraction === undefined || !Number.isFinite(fraction)) return DASH;
  const pct = fraction * 100;
  const abs = Math.abs(pct);
  const options: Intl.NumberFormatOptions =
    abs === 0
      ? { maximumFractionDigits: 0 }
      : abs >= 10
        ? { minimumFractionDigits: 1, maximumFractionDigits: 1 }
        : abs >= 1
          ? { minimumFractionDigits: 2, maximumFractionDigits: 2 }
          : { minimumSignificantDigits: 2, maximumSignificantDigits: 2 };
  return `${new Intl.NumberFormat(locale, options).format(pct)} %`;
}

/** An amount in full, grouped, without decimals unless it is small. */
export function formatAmount(value: number | null | undefined, currency?: string | null): string {
  if (value === null || value === undefined || !Number.isFinite(value)) return DASH;
  const digits = Math.abs(value) < 100 && value % 1 !== 0 ? 2 : 0;
  const text = new Intl.NumberFormat(locale, {
    minimumFractionDigits: digits,
    maximumFractionDigits: digits,
  }).format(value);
  return currency ? `${text} ${currency}` : text;
}

/** An amount shortened for tiles and axes: 125.3 M, 3.77 bn. */
export function formatCompact(value: number | null | undefined, currency?: string | null): string {
  if (value === null || value === undefined || !Number.isFinite(value)) return DASH;
  const abs = Math.abs(value);
  const [divisor, suffix] =
    abs >= 1e9 ? [1e9, " bn"] : abs >= 1e6 ? [1e6, " M"] : abs >= 1e3 ? [1e3, " k"] : [1, ""];
  const scaled = value / divisor;
  const digits = divisor === 1 ? 0 : Math.abs(scaled) >= 100 ? 0 : Math.abs(scaled) >= 10 ? 1 : 2;
  const text = new Intl.NumberFormat(locale, {
    minimumFractionDigits: digits,
    maximumFractionDigits: digits,
  }).format(scaled);
  return `${text}${suffix}${currency ? ` ${currency}` : ""}`;
}

export function formatCount(value: number | null | undefined): string {
  if (value === null || value === undefined) return DASH;
  return new Intl.NumberFormat(locale).format(value);
}

/** The exact value, for a `title` attribute. */
export function exact(value: number | null | undefined): string | undefined {
  return value === null || value === undefined ? undefined : String(value);
}
