// Funds with their figures, linking to the investor page of each (used by the investor ranking
// and by a banking group's page).

import { Link, useSearchParams } from "react-router";
import type { FundView } from "~/api/types";
import { exact, formatAmount, formatCompact, formatCount, formatPct } from "~/format";
import { t } from "~/i18n";
import { linkTo } from "~/state";
import DataTable from "./DataTable";
import type { Column } from "./DataTable";

export default function FundsTable({
  funds,
  currency,
  csvName,
  highlightId,
}: {
  funds: FundView[];
  currency: string;
  csvName: string;
  highlightId?: number;
}) {
  const [search] = useSearchParams();
  const columns: Column<FundView>[] = [
    {
      key: "name",
      label: t.columns.fund,
      value: (f) => f.name,
      search: true,
      render: (f) => (
        <Link to={linkTo(`/investor/funds/${f.fund_id}`, search)} className="text-accent-ink hover:underline">
          {f.name ?? `#${f.fund_id}`}
        </Link>
      ),
    },
    { key: "management", label: t.columns.management, value: (f) => f.management_company, search: true },
    {
      key: "banks",
      label: t.columns.banks,
      value: (f) => f.banking_groups.join(", ") || null,
      search: true,
    },
    { key: "sfdr", label: t.columns.sfdr, value: (f) => f.sfdr },
    {
      key: "share",
      label: t.columns.share,
      numeric: true,
      value: (f) => f.exposure_pct,
      render: (f) => <span title={exact(f.exposure_pct)}>{formatPct(f.exposure_pct)}</span>,
    },
    {
      key: "amount",
      label: t.columns.valueEur(currency),
      numeric: true,
      value: (f) => f.exposure_eur,
      render: (f) => <span title={formatAmount(f.exposure_eur, currency)}>{formatCompact(f.exposure_eur)}</span>,
    },
    {
      key: "net",
      label: t.columns.netAssets,
      numeric: true,
      value: (f) => f.total_net_assets,
      render: (f) => <span title={formatAmount(f.total_net_assets, f.currency)}>{formatCompact(f.total_net_assets, f.currency)}</span>,
    },
    { key: "holdings", label: t.columns.holdings, numeric: true, value: (f) => f.holdings, render: (f) => formatCount(f.holdings) },
    { key: "companies", label: t.columns.companies, numeric: true, value: (f) => f.companies, render: (f) => formatCount(f.companies) },
  ];
  return (
    <DataTable
      rows={funds}
      columns={columns}
      rowKey={(f) => f.fund_id}
      initialSort={{ key: "share", desc: true }}
      csvName={csvName}
      highlight={highlightId === undefined ? undefined : (f) => f.fund_id === highlightId}
    />
  );
}
