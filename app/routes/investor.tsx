// Investor: find a fund, or see every fund ranked by the share of its net assets in listed
// companies (docs/profiles-and-views.md § Investor).

import { useMemo, useState } from "react";
import { useLoaderData, useNavigate, useSearchParams } from "react-router";
import type { Route } from "./+types/investor";
import { viewContext } from "~/api/context";
import { RankingBars } from "~/charts/charts";
import { formatCompact } from "~/format";
import { t } from "~/i18n";
import { distinct, filterFunds } from "~/select";
import { linkTo } from "~/state";
import FundSearch from "~/ui/FundSearch";
import FundsTable from "~/ui/FundsTable";
import { Card, CardTitle, Notice, PageTitle, Warnings } from "~/ui/primitives";
import Select from "~/ui/Select";
import { useAdjusted } from "./shell";

export async function clientLoader({ request }: Route.ClientLoaderArgs) {
  const { api, lists } = await viewContext(request);
  return { funds: await api.funds(lists) };
}

export { default as ErrorBoundary } from "~/ui/RouteError";

export function meta() {
  return [{ title: `${t.investor.title} · ${t.app.name}` }];
}

const TOP = 25;

export default function Investor() {
  const { funds } = useLoaderData<typeof clientLoader>();
  const { currency } = useAdjusted();
  const navigate = useNavigate();
  const [search] = useSearchParams();
  const [managementCompany, setManagementCompany] = useState("");
  const [bankingGroup, setBankingGroup] = useState("");
  const [sfdr, setSfdr] = useState("");

  const all = funds.data;
  const filtered = useMemo(
    () => filterFunds(all, { managementCompany, bankingGroup, sfdr }),
    [all, managementCompany, bankingGroup, sfdr],
  );
  const ranked = filtered
    .filter((fund) => fund.exposure_pct !== null)
    .sort((a, b) => (b.exposure_pct ?? 0) - (a.exposure_pct ?? 0));
  const withoutPct = filtered.length - ranked.length;
  const bars = ranked.slice(0, TOP).map((fund) => ({
    id: String(fund.fund_id),
    label: fund.name ?? `#${fund.fund_id}`,
    value: fund.exposure_pct,
    detail: [fund.management_company, formatCompact(fund.exposure_eur, currency)].filter(Boolean).join(" · "),
  }));

  return (
    <div className="space-y-5">
      <PageTitle title={t.investor.title} subtitle={t.investor.subtitle} />
      <div className="max-w-2xl">
        <FundSearch funds={all} autoFocus />
      </div>
      <Warnings warnings={funds.warnings} />

      <Card>
        <CardTitle title={t.investor.rankingTitle} help={t.investor.rankingHelp} />
        <div className="mb-4 flex flex-wrap gap-3">
          <Select
            label={t.investor.filterManagement}
            value={managementCompany}
            onChange={setManagementCompany}
            options={distinct(all.map((f) => f.management_company))}
            anyLabel={t.investor.any}
          />
          <Select
            label={t.investor.filterBank}
            value={bankingGroup}
            onChange={setBankingGroup}
            options={distinct(all.flatMap((f) => f.banking_groups))}
            anyLabel={t.investor.any}
          />
          <Select
            label={t.investor.filterSfdr}
            value={sfdr}
            onChange={setSfdr}
            options={distinct(all.map((f) => f.sfdr))}
            anyLabel={t.investor.any}
          />
        </div>
        <p className="mb-1 text-xs text-muted">{t.investor.top(bars.length, ranked.length)}</p>
        <RankingBars
          bars={bars}
          kind="pct"
          label={t.investor.rankingTitle}
          onSelect={(id) => navigate(linkTo(`/investor/funds/${id}`, search))}
        />
        {withoutPct > 0 && (
          <div className="mt-3">
            <Notice>{t.investor.noPct(withoutPct)}</Notice>
          </div>
        )}
        <div className="mt-5">
          <FundsTable funds={filtered} currency={currency} csvName="funds" />
        </div>
      </Card>
    </div>
  );
}
