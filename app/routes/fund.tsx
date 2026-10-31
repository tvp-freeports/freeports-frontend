// One fund for the investor: the headline share and amount, where it sits among other funds, by
// list, by company, and every listed holding with its report page.

import { useState } from "react";
import { Link, useLoaderData, useSearchParams } from "react-router";
import type { Route } from "./+types/fund";
import { viewContext } from "~/api/context";
import { ApiError } from "~/api/client";
import { CompanyTreemap, ListBars, PeerStrip } from "~/charts/charts";
import { exact, formatAmount, formatCompact, formatCount, formatPct } from "~/format";
import { t } from "~/i18n";
import { byCompany } from "~/select";
import { linkTo } from "~/state";
import { FormatVouchers } from "~/ui/grants";
import HoldingsTable, { SourceLink } from "~/ui/HoldingsTable";
import { Card, CardTitle, coverageNote, Empty, Kpi, Notice, PageTitle, Warnings } from "~/ui/primitives";
import { useAdjusted, useListColors } from "./shell";

export async function clientLoader({ request, params }: Route.ClientLoaderArgs) {
  const id = Number(params.fundId);
  if (!Number.isInteger(id)) throw new ApiError(400, `\`${params.fundId}\` is not a fund ID`, request.url);
  const { api, lists } = await viewContext(request);
  const [fund, holdings, funds, grants] = await Promise.all([
    api.fund(id, lists),
    api.holdings(id, lists),
    api.funds(lists),
    api.grantsOf("formats_repo"),
  ]);
  return { fund, holdings, funds, grants };
}

export { default as ErrorBoundary } from "~/ui/RouteError";

export function meta({ data }: Route.MetaArgs) {
  return [{ title: `${data?.fund.data.name ?? t.columns.fund} · ${t.app.name}` }];
}

export default function Fund() {
  const { fund: answer, holdings, funds, grants } = useLoaderData<typeof clientLoader>();
  const fund = answer.data;
  const { currency, date } = useAdjusted();
  const colorOf = useListColors();
  const [search] = useSearchParams();
  const [company, setCompany] = useState<string | undefined>();

  const peers = (scope: typeof funds.data) =>
    scope
      .filter((f) => f.exposure_pct !== null)
      .map((f) => ({ id: String(f.fund_id), label: f.name ?? `#${f.fund_id}`, value: f.exposure_pct as number }));
  const peerRows = [{ name: t.investor.fund.allFunds, peers: peers(funds.data), highlightId: String(fund.fund_id) }];
  if (fund.fund_group) {
    peerRows.push({
      name: t.investor.fund.inGroup(fund.fund_group),
      peers: peers(funds.data.filter((f) => f.fund_group === fund.fund_group)),
      highlightId: String(fund.fund_id),
    });
  }
  const companies = byCompany(holdings.data);
  const hasAmounts = companies.some((c) => c.amount > 0);
  const listNames = answer.lists;

  return (
    <div className="space-y-5">
      <Link to={linkTo("/investor", search)} className="text-sm text-accent-ink hover:underline">
        ← {t.investor.fund.back}
      </Link>
      <PageTitle
        title={fund.name ?? `#${fund.fund_id}`}
        subtitle={
          <dl className="flex flex-wrap gap-x-5 gap-y-1">
            {fund.management_company && <Meta label={t.investor.fund.managedBy}>{fund.management_company}</Meta>}
            {fund.investment_managers.length > 0 && (
              <Meta label={t.investor.fund.advisedBy}>{fund.investment_managers.join(", ")}</Meta>
            )}
            {fund.fund_group && <Meta label={t.investor.fund.group}>{fund.fund_group}</Meta>}
            {fund.banking_groups.length > 0 && (
              <Meta label={t.investor.fund.banks}>
                {fund.banking_groups.map((bank, i) => (
                  <span key={bank}>
                    {i > 0 && ", "}
                    <Link to={linkTo(`/saver/banks/${encodeURIComponent(bank)}`, search)} className="text-accent-ink hover:underline">
                      {bank}
                    </Link>
                  </span>
                ))}
              </Meta>
            )}
            {fund.sfdr && <Meta label={t.columns.sfdr}>{fund.sfdr}</Meta>}
            <Meta label={t.investor.fund.report}>
              <SourceLink report={fund.report} page={null} />
              {fund.report_date && ` · ${fund.report_date}`}
              {fund.format && ` · ${fund.format}`}
            </Meta>
            {fund.name_changes.length > 0 && (
              <Meta label={t.investor.fund.formerNames}>{fund.name_changes.map((c) => c.old_name).filter(Boolean).join(", ")}</Meta>
            )}
          </dl>
        }
      />

      <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
        <Kpi
          label={t.metric.exposurePct}
          value={formatPct(fund.exposure_pct)}
          exactValue={exact(fund.exposure_pct)}
          help={t.metric.exposurePctHelp}
          note={fund.exposure !== null ? `${formatAmount(fund.exposure, fund.currency)} of ${formatCompact(fund.total_net_assets, fund.currency)}` : undefined}
        />
        <Kpi
          label={`${t.metric.exposureEur} (${currency})`}
          value={formatCompact(fund.exposure_eur, currency)}
          exactValue={formatAmount(fund.exposure_eur, currency)}
          help={t.metric.exposureEurHelp(currency, date)}
          note={coverageNote(answer.coverage) ?? (date ? `as of ${date}` : undefined)}
        />
        <Kpi label={t.metric.holdings} value={formatCount(fund.holdings)} />
        <Kpi label={t.metric.companies} value={formatCount(fund.companies)} />
      </div>
      <Warnings warnings={answer.warnings} />

      {grants && fund.format && (
        <Card>
          <CardTitle title={t.grants.vouchedTitle} help={t.grants.vouchedHelp(fund.format)} />
          <FormatVouchers format={fund.format} model={grants} to={linkTo("/grants", search, { part: "formats_repo", lens: "tree" })} />
        </Card>
      )}

      {fund.holdings === 0 ? (
        <Card>
          <Empty>{t.investor.fund.noExposure}</Empty>
        </Card>
      ) : (
        <>
          <div className="grid gap-5 lg:grid-cols-2">
            <Card>
              <CardTitle title={t.investor.fund.peersTitle} help={t.investor.fund.peersHelp} />
              <PeerStrip rows={peerRows} label={t.investor.fund.peersTitle} />
            </Card>
            <Card>
              <CardTitle title={t.investor.fund.byListTitle} help={listNames.length > 1 ? t.investor.fund.byListHelp : undefined} />
              <ListBars
                kind="pct"
                label={t.investor.fund.byListTitle}
                rows={listNames.map((list) => ({
                  list,
                  value: fund.by_list[list]?.exposure_pct ?? null,
                  color: colorOf(list),
                  detail: `${formatCount(fund.by_list[list]?.holdings ?? 0)} ${t.metric.holdings.toLowerCase()} · ${formatCompact(fund.by_list[list]?.exposure_eur ?? null, currency)}`,
                }))}
              />
            </Card>
          </div>

          <Card>
            <CardTitle title={t.investor.fund.companiesTitle} help={hasAmounts ? t.investor.fund.companiesHelp(currency) : undefined} />
            {hasAmounts ? (
              <CompanyTreemap
                label={t.investor.fund.companiesTitle}
                currency={currency}
                rows={companies
                  .filter((c) => c.amount > 0)
                  .map((c) => ({ name: c.name, value: c.amount, detail: `${c.holdings} ${t.metric.holdings.toLowerCase()}` }))}
                onSelect={setCompany}
              />
            ) : (
              <Notice>{t.investor.fund.companiesNoAmounts}</Notice>
            )}
          </Card>

          <Card>
            <CardTitle title={t.investor.fund.holdingsTitle} help={coverageNote(holdings.coverage)} />
            <HoldingsTable
              holdings={holdings.data}
              currency={currency}
              csvName={`fund-${fund.fund_id}-holdings`}
              initialFilter={company}
            />
          </Card>

          {fund.assets_history.length > 1 && (
            <Card>
              <CardTitle title={t.investor.fund.historyTitle} />
              <ul className="tabular grid gap-1 text-sm sm:grid-cols-2">
                {fund.assets_history.map((row) => (
                  <li key={`${row.date}-${row.report}`} className="flex justify-between gap-3 border-b border-line py-1">
                    <span className="text-ink-2">{row.date}</span>
                    <span className="text-ink">{formatAmount(row.total_net_assets, row.currency)}</span>
                  </li>
                ))}
              </ul>
            </Card>
          )}
        </>
      )}
    </div>
  );
}

function Meta({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <div className="flex gap-1.5">
      <dt className="text-muted">{label}</dt>
      <dd className="text-ink">{children}</dd>
    </div>
  );
}
