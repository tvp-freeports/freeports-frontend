// One banking group for the saver: headline, by list, inside the group (sunburst), its funds and
// the companies they hold most.

import { Suspense } from "react";
import { Await, Link, useLoaderData, useSearchParams } from "react-router";
import type { Route } from "./+types/bank";
import { viewContext } from "~/api/context";
import { optional } from "~/api/client";
import type { HoldingView } from "~/api/types";
import { ListBars, RankingBars, Sunburst } from "~/charts/charts";
import type { SunburstNode } from "~/charts/charts";
import { exact, formatAmount, formatCompact, formatCount, formatPct } from "~/format";
import { t } from "~/i18n";
import { byCompany, mapLimited } from "~/select";
import { linkTo } from "~/state";
import FundsTable from "~/ui/FundsTable";
import HoldingsTable from "~/ui/HoldingsTable";
import { Card, CardTitle, coverageNote, Kpi, Notice, PageTitle, Unavailable, Warnings } from "~/ui/primitives";
import { useAdjusted, useListColors } from "./shell";

export async function clientLoader({ request, params }: Route.ClientLoaderArgs) {
  const { api, lists } = await viewContext(request);
  const name = params.name;
  const group = await optional(api.bankingGroup(name, lists));
  // Not awaited: the page shows while every member's holdings are read for the sunburst.
  const holdings = group.ok
    ? mapLimited(group.value.data.members, 6, async (fund) => ({ fund, holdings: (await api.holdings(fund.fund_id, lists)).data }))
    : Promise.resolve([]);
  return { name, group, holdings };
}

export { default as ErrorBoundary } from "~/ui/RouteError";

export function meta({ params }: Route.MetaArgs) {
  return [{ title: `${params.name} · ${t.app.name}` }];
}

function sunburstNodes(
  group: string,
  members: { fund: { fund_id: number; name: string | null }; holdings: HoldingView[] }[],
  currency: string,
): SunburstNode[] {
  const fundNodes = members.flatMap(({ fund, holdings }) => {
    const companies = byCompany(holdings).filter((c) => c.amount > 0);
    const total = companies.reduce((sum, c) => sum + c.amount, 0);
    if (total === 0) return [];
    const id = `f${fund.fund_id}`;
    const name = fund.name ?? `#${fund.fund_id}`;
    return [
      { id, label: name, parent: "root", value: total, hover: `<b>${name}</b><br>${formatCompact(total, currency)}` },
      ...companies.map((c) => ({
        id: `${id}/${c.name}`,
        label: c.name,
        parent: id,
        value: c.amount,
        hover: `<b>${c.name}</b><br>${name}<br>${formatCompact(c.amount, currency)}`,
      })),
    ];
  });
  const total = fundNodes.filter((n) => n.parent === "root").reduce((sum, n) => sum + n.value, 0);
  return [{ id: "root", label: group, parent: "", value: total, hover: `<b>${group}</b><br>${formatCompact(total, currency)}` }, ...fundNodes];
}

export default function Bank() {
  const { name, group, holdings } = useLoaderData<typeof clientLoader>();
  const { currency } = useAdjusted();
  const colorOf = useListColors();
  const [search] = useSearchParams();
  const back = (
    <Link to={linkTo("/saver", search)} className="text-sm text-accent-ink hover:underline">
      ← {t.saver.bank.back}
    </Link>
  );

  if (!group.ok) {
    return (
      <div className="space-y-5">
        {back}
        <PageTitle title={name} />
        <Unavailable reason={group.reason} />
      </div>
    );
  }
  const answer = group.value;
  const bank = answer.data;
  const partial = bank.covered.funds < bank.funds;

  return (
    <div className="space-y-5">
      {back}
      <PageTitle
        title={bank.name}
        subtitle={
          bank.details && (
            <span className="flex flex-wrap gap-x-4">
              {Object.entries(bank.details).map(([key, value]) => (
                <span key={key}>
                  <span className="text-muted">{key}</span> <span className="text-ink">{String(value ?? "—")}</span>
                </span>
              ))}
            </span>
          )
        }
      />
      <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
        <Kpi
          label={t.metric.exposurePct}
          value={formatPct(bank.exposure_pct)}
          exactValue={exact(bank.exposure_pct)}
          help={t.saver.bank.shareHelp}
          note={
            bank.covered.exposure_eur !== null
              ? `${formatCompact(bank.covered.exposure_eur, currency)} of ${formatCompact(bank.covered.total_net_assets_eur, currency)}`
              : t.saver.noPct
          }
        />
        <Kpi
          label={`${t.metric.exposureEur} (${currency})`}
          value={formatCompact(bank.exposure_eur, currency)}
          exactValue={formatAmount(bank.exposure_eur, currency)}
          note={coverageNote(answer.coverage)}
        />
        <Kpi label={t.metric.funds} value={formatCount(bank.funds)} note={partial ? t.coverage.partialGroup(bank.covered.funds, bank.funds) : undefined} />
        <Kpi label={t.metric.companies} value={formatCount(bank.companies)} note={`${formatCount(bank.holdings)} ${t.metric.holdings.toLowerCase()}`} />
      </div>
      <Warnings warnings={answer.warnings} />

      <div className="grid gap-5 lg:grid-cols-2">
        <Card>
          <CardTitle title={t.saver.bank.sunburstTitle} help={t.saver.bank.sunburstHelp} />
          <Suspense fallback={<p className="py-20 text-center text-sm text-muted">{t.saver.bank.sunburstLoading}</p>}>
            <Await resolve={holdings} errorElement={<Notice tone="warn">{t.state.errorTitle}</Notice>}>
              {(members) => <Sunburst label={t.saver.bank.sunburstTitle} nodes={sunburstNodes(bank.name, members, currency)} />}
            </Await>
          </Suspense>
        </Card>
        <Card>
          <CardTitle title={t.saver.bank.topTitle} />
          <RankingBars
            kind="amount"
            currency={currency}
            label={t.saver.bank.topTitle}
            bars={bank.top_companies
              .filter((c) => c.exposure_eur !== null)
              .slice(0, 15)
              .map((c) => ({
                id: c.name,
                label: c.name,
                value: c.exposure_eur,
                detail: `${c.funds} ${t.metric.funds.toLowerCase()} · ${c.lists.join(", ")}`,
              }))}
          />
        </Card>
      </div>

      {answer.lists.length > 1 && (
        <Card>
          <CardTitle title={t.saver.bank.byListTitle} help={t.investor.fund.byListHelp} />
          <ListBars
            kind="pct"
            label={t.saver.bank.byListTitle}
            rows={answer.lists.map((list) => ({
              list,
              value: bank.by_list[list]?.exposure_pct ?? null,
              color: colorOf(list),
              detail: formatCompact(bank.by_list[list]?.exposure_eur ?? null, currency),
            }))}
          />
        </Card>
      )}

      <Card>
        <CardTitle title={t.saver.bank.fundsTitle} help={t.investor.rankingHelp} />
        <FundsTable funds={bank.members} currency={currency} csvName={`${bank.name}-funds`} />
      </Card>

      <Card>
        <CardTitle title={t.saver.bank.holdingsTitle} help={coverageNote(answer.coverage)} />
        <Suspense fallback={<p className="py-10 text-center text-sm text-muted">{t.saver.bank.sunburstLoading}</p>}>
          <Await resolve={holdings} errorElement={<Notice tone="warn">{t.state.errorTitle}</Notice>}>
            {(members) => (
              <HoldingsTable
                withFund
                holdings={members.flatMap(({ fund, holdings: rows }) => rows.map((row) => ({ ...row, fund })))}
                currency={currency}
                csvName={`${bank.name}-holdings`}
              />
            )}
          </Await>
        </Suspense>
      </Card>
    </div>
  );
}
