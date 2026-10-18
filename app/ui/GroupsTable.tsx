// Banking groups (or fund groups) with their figures; `covered` shown so the share can be checked.

import { Link, useSearchParams } from "react-router";
import type { GroupView } from "~/api/types";
import { exact, formatAmount, formatCompact, formatCount, formatPct } from "~/format";
import { t } from "~/i18n";
import { linkTo } from "~/state";
import DataTable from "./DataTable";
import type { Column } from "./DataTable";

export default function GroupsTable({ groups, currency, csvName }: { groups: GroupView[]; currency: string; csvName: string }) {
  const [search] = useSearchParams();
  const columns: Column<GroupView>[] = [
    {
      key: "name",
      label: t.saver.pickLabel,
      value: (g) => g.name,
      search: true,
      render: (g) => (
        <Link to={linkTo(`/saver/banks/${encodeURIComponent(g.name)}`, search)} className="text-accent-ink hover:underline">
          {g.name}
        </Link>
      ),
    },
    {
      key: "share",
      label: t.columns.share,
      numeric: true,
      value: (g) => g.exposure_pct,
      render: (g) => <span title={exact(g.exposure_pct)}>{formatPct(g.exposure_pct)}</span>,
    },
    {
      key: "amount",
      label: t.columns.valueEur(currency),
      numeric: true,
      value: (g) => g.exposure_eur,
      render: (g) => <span title={formatAmount(g.exposure_eur, currency)}>{formatCompact(g.exposure_eur)}</span>,
    },
    {
      key: "net",
      label: t.columns.netAssets,
      numeric: true,
      value: (g) => g.total_net_assets_eur,
      render: (g) => <span title={formatAmount(g.total_net_assets_eur, currency)}>{formatCompact(g.total_net_assets_eur)}</span>,
    },
    {
      key: "funds",
      label: t.columns.funds,
      numeric: true,
      value: (g) => g.funds,
      csv: (g) => g.funds,
      render: (g) => (
        <span title={g.covered.funds < g.funds ? t.coverage.partialGroup(g.covered.funds, g.funds) : undefined}>
          {formatCount(g.funds)}
          {g.covered.funds < g.funds && <span className="text-warn"> ({formatCount(g.covered.funds)} ▲)</span>}
        </span>
      ),
    },
    { key: "holdings", label: t.columns.holdings, numeric: true, value: (g) => g.holdings, render: (g) => formatCount(g.holdings) },
    { key: "companies", label: t.columns.companies, numeric: true, value: (g) => g.companies, render: (g) => formatCount(g.companies) },
  ];
  return <DataTable rows={groups} columns={columns} rowKey={(g) => g.name} initialSort={{ key: "share", desc: true }} csvName={csvName} />;
}
