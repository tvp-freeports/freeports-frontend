// A fund's listed holdings, each pointing at the report page it was read from.

import { Link, useSearchParams } from "react-router";
import type { FundView, HoldingView } from "~/api/types";
import { useListColors } from "~/routes/shell";
import { exact, formatAmount, formatCount, formatPct } from "~/format";
import { t } from "~/i18n";
import { linkTo } from "~/state";
import DataTable from "./DataTable";
import type { Column } from "./DataTable";
import { ListBadge } from "./primitives";

export function SourceLink({ report, page }: { report: string | null; page: number | null }) {
  const [search] = useSearchParams();
  if (!report) return <>—</>;
  return (
    <Link
      to={`${linkTo("/method", search, { report })}#report-${encodeURIComponent(report)}`}
      className="whitespace-nowrap text-accent-ink hover:underline"
      title={t.method.reportLink}
    >
      {report}
      {page !== null && `, p. ${page}`}
    </Link>
  );
}

/** A holding with the fund it belongs to, for tables spanning several funds. */
export type FundHolding = HoldingView & { fund?: FundView };

export default function HoldingsTable({
  holdings,
  currency,
  csvName,
  initialFilter,
  withFund = false,
}: {
  holdings: FundHolding[];
  currency: string;
  csvName: string;
  initialFilter?: string;
  /** Add the fund and fund-group columns (a banking group's holdings). */
  withFund?: boolean;
}) {
  const colorOf = useListColors();
  const [search] = useSearchParams();
  const fundColumns: Column<FundHolding>[] = withFund
    ? [
        {
          key: "fund",
          label: t.columns.fund,
          value: (h) => h.fund?.name ?? null,
          search: true,
          render: (h) =>
            h.fund ? (
              <Link to={linkTo(`/investor/funds/${h.fund.fund_id}`, search)} className="text-accent-ink hover:underline">
                {h.fund.name ?? `#${h.fund.fund_id}`}
              </Link>
            ) : (
              "—"
            ),
        },
        { key: "group", label: t.columns.group, value: (h) => h.fund?.fund_group ?? null, search: true },
      ]
    : [];
  const columns: Column<FundHolding>[] = [
    ...fundColumns,
    {
      key: "company",
      label: t.columns.company,
      value: (h) => h.investee,
      search: true,
      render: (h) => (
        <div>
          <div className="text-ink">{h.investee}</div>
          {h.triggering_text && h.triggering_text !== h.investee && (
            <div className="text-xs text-muted">{h.triggering_text}</div>
          )}
        </div>
      ),
    },
    {
      key: "lists",
      label: t.columns.lists,
      value: (h) => h.lists.join(", "),
      search: true,
      render: (h) => (
        <div className="flex flex-wrap gap-1">
          {h.lists.map((name) => (
            <ListBadge key={name} name={name} color={colorOf(name)} />
          ))}
        </div>
      ),
    },
    {
      key: "instrument",
      label: t.columns.instrument,
      value: (h) => h.financial_instrument,
      search: true,
      render: (h) => (
        <div>
          <div>{h.financial_instrument ?? "—"}</div>
          {(h.maturity || h.interest_rate !== null) && (
            <div className="text-xs text-muted">
              {[h.interest_rate !== null && formatPct(h.interest_rate), h.maturity].filter(Boolean).join(" · ")}
            </div>
          )}
        </div>
      ),
    },
    {
      key: "quantity",
      label: t.columns.quantity,
      numeric: true,
      value: (h) => h.nominal_quantity,
      render: (h) => <span title={exact(h.nominal_quantity)}>{formatCount(h.nominal_quantity)}</span>,
    },
    {
      key: "value",
      label: t.columns.value,
      numeric: true,
      value: (h) => h.market_value,
      render: (h) => <span title={exact(h.market_value)}>{formatAmount(h.market_value, h.currency)}</span>,
    },
    {
      key: "eur",
      label: t.columns.valueEur(currency),
      numeric: true,
      value: (h) => h.market_value_eur,
      render: (h) => <span title={exact(h.market_value_eur)}>{formatAmount(h.market_value_eur)}</span>,
    },
    {
      key: "pct",
      label: t.columns.pctNetAssets,
      numeric: true,
      value: (h) => h.pct_net_assets,
      render: (h) => <span title={exact(h.pct_net_assets)}>{formatPct(h.pct_net_assets)}</span>,
    },
    {
      key: "source",
      label: t.columns.source,
      value: (h) => (h.report ? `${h.report} p. ${h.report_page ?? ""}` : null),
      csv: (h) => (h.report ? `${h.report}:${h.report_page ?? ""}` : null),
      render: (h) => <SourceLink report={h.report} page={h.report_page} />,
    },
  ];
  return (
    <DataTable
      key={initialFilter}
      rows={holdings}
      columns={columns}
      rowKey={(h) => `${h.fund?.fund_id ?? ""}-${h.investment_id}`}
      initialSort={{ key: "value", desc: true }}
      csvName={csvName}
      initialFilter={initialFilter}
    />
  );
}
