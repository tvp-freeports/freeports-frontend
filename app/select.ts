// Page-side shaping of backend answers: searching, filtering, grouping for display. Nothing here
// computes a metric of docs/metrics.md; sums are of amounts the backend already served, to lay
// them out by company.

import type { FundView, HoldingView } from "./api/types";

function norm(text: string | null | undefined): string {
  return (text ?? "").normalize("NFKD").replace(/\p{M}/gu, "").toLowerCase();
}

/** Funds matching every word of the query in name, management company or banking groups, best first. */
export function searchFunds(funds: FundView[], query: string, limit = 12): FundView[] {
  const words = norm(query).split(/\s+/).filter(Boolean);
  if (!words.length) return [];
  const scored = funds.flatMap((fund) => {
    const name = norm(fund.name);
    const haystack = [name, norm(fund.management_company), ...fund.banking_groups.map(norm), norm(fund.fund_group)].join(" ");
    if (!words.every((word) => haystack.includes(word))) return [];
    const score = words.every((word) => name.includes(word)) ? (name.startsWith(words[0]) ? 0 : 1) : 2;
    return [{ fund, score }];
  });
  return scored
    .sort((a, b) => a.score - b.score || (a.fund.name ?? "").localeCompare(b.fund.name ?? ""))
    .slice(0, limit)
    .map((entry) => entry.fund);
}

export interface FundFilter {
  managementCompany?: string | null;
  bankingGroup?: string | null;
  sfdr?: string | null;
}

export function filterFunds(funds: FundView[], filter: FundFilter): FundView[] {
  return funds.filter(
    (fund) =>
      (!filter.managementCompany || fund.management_company === filter.managementCompany) &&
      (!filter.bankingGroup || fund.banking_groups.includes(filter.bankingGroup)) &&
      (!filter.sfdr || fund.sfdr === filter.sfdr),
  );
}

/** The distinct non-empty values of a field, sorted, for a filter's options. */
export function distinct(values: (string | null | undefined)[]): string[] {
  return [...new Set(values.filter((value): value is string => !!value))].sort((a, b) => a.localeCompare(b));
}

export interface CompanyAmount {
  name: string;
  /** Σ of the holdings' amounts in the adjusted currency, over the holdings that have one. */
  amount: number;
  holdings: number;
  /** Holdings of this company without an adjusted value (not in `amount`). */
  uncovered: number;
}

/** A fund's listed holdings laid out by company, largest amount first. */
export function byCompany(holdings: HoldingView[]): CompanyAmount[] {
  const map = new Map<string, CompanyAmount>();
  for (const holding of holdings) {
    const name = holding.investee ?? "—";
    const entry = map.get(name) ?? { name, amount: 0, holdings: 0, uncovered: 0 };
    entry.holdings += 1;
    if (holding.market_value_eur === null) entry.uncovered += 1;
    else entry.amount += holding.market_value_eur;
    map.set(name, entry);
  }
  return [...map.values()].sort((a, b) => b.amount - a.amount || a.name.localeCompare(b.name));
}

/** Runs `task` over `items` with at most `limit` at a time, keeping the order of the results. */
export async function mapLimited<T, R>(items: T[], limit: number, task: (item: T) => Promise<R>): Promise<R[]> {
  const results: R[] = new Array(items.length);
  let next = 0;
  async function worker() {
    while (next < items.length) {
      const index = next++;
      results[index] = await task(items[index]);
    }
  }
  await Promise.all(Array.from({ length: Math.min(limit, items.length) }, worker));
  return results;
}

export interface SharedCell {
  company: string;
  /** How many of the items hold the company. */
  holders: number;
  /** Amount per item, in item order; `null` when the item does not hold it. */
  amounts: (number | null)[];
}

/**
 * Companies across several items (funds or groups), the most shared first, then the largest
 * total amount. Each item gives its amounts by company.
 */
export function sharedCompanies(items: Map<string, number | null>[], limit = 30): { rows: SharedCell[]; total: number } {
  const names = new Set(items.flatMap((item) => [...item.keys()]));
  const rows = [...names].map((company) => {
    const amounts = items.map((item) => (item.has(company) ? (item.get(company) ?? 0) : null));
    return { company, holders: amounts.filter((a) => a !== null).length, amounts };
  });
  const sum = (row: SharedCell) => row.amounts.reduce<number>((acc, a) => acc + (a ?? 0), 0);
  rows.sort((a, b) => b.holders - a.holders || sum(b) - sum(a) || a.company.localeCompare(b.company));
  return { rows: rows.slice(0, limit), total: rows.length };
}
