// Names for the schemas of the backend contract (`schema.d.ts` is generated: `npm run gen:api`).

import type { components } from "./schema";

type S = components["schemas"];

export type Coverage = S["CoverageView"];
export type Covered = S["CoveredView"];
export type FundView = S["FundView"];
export type FundDetail = S["FundDetail"];
export type HoldingView = S["HoldingView"];
export type GroupView = S["GroupView"];
export type GroupDetail = S["GroupDetail"];
export type CompanyView = S["CompanyView"];
export type CompanyDetail = S["CompanyDetail"];
export type HeldBy = S["HeldBy"];
export type ListView = S["ListView"];
export type ReportView = S["ReportView"];
export type Traceability = S["Traceability"];
export type Health = S["Health"];
export type GrantsSummary = S["GrantsSummary"];
export type GrantsView = S["GrantsView"];
/** `run.json` (the engine's `run-record.schema.json`), shown field by field without assuming its
 *  shape: every field the record holds is displayed, even one this site does not know. */
export type RunRecord = Record<string, unknown>;

/** Every view answers this envelope (docs/api.md § Views). */
export interface Envelope<T> {
  lists: string[];
  data: T;
  coverage: Coverage;
  warnings: string[];
}

export type FundByList = FundView["by_list"][string];
export type GroupByList = GroupView["by_list"][string];
