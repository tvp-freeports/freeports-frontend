// Saver: banking groups, ranked, and every fund placed by group (docs/profiles-and-views.md §
// Saver). Without `banking_groups_to_funds.csv` the node answers 503 and the page says why.

import { useLoaderData, useNavigate, useSearchParams } from "react-router";
import type { Route } from "./+types/saver";
import { viewContext } from "~/api/context";
import { optional } from "~/api/client";
import { BankFundBubbles, RankingBars } from "~/charts/charts";
import type { Bubble } from "~/charts/charts";
import { formatCompact } from "~/format";
import { t } from "~/i18n";
import { linkTo } from "~/state";
import GroupsTable from "~/ui/GroupsTable";
import { Card, CardTitle, PageTitle, Unavailable, Warnings } from "~/ui/primitives";
import { useAdjusted } from "./shell";

export async function clientLoader({ request }: Route.ClientLoaderArgs) {
  const { api, lists } = await viewContext(request);
  const [groups, funds] = await Promise.all([optional(api.bankingGroups(lists)), api.funds(lists)]);
  return { groups, funds };
}

export { default as ErrorBoundary } from "~/ui/RouteError";

export function meta() {
  return [{ title: `${t.saver.title} · ${t.app.name}` }];
}

export default function Saver() {
  const { groups, funds } = useLoaderData<typeof clientLoader>();
  const { currency } = useAdjusted();
  const navigate = useNavigate();
  const [search] = useSearchParams();

  if (!groups.ok) {
    return (
      <div className="space-y-5">
        <PageTitle title={t.saver.title} subtitle={t.saver.subtitle} />
        <Unavailable reason={groups.reason} />
      </div>
    );
  }
  const answer = groups.value;
  const ranked = [...answer.data].sort((a, b) => (b.exposure_pct ?? -1) - (a.exposure_pct ?? -1));
  const names = ranked.map((g) => g.name);
  const bubbles: Bubble[] = funds.data.flatMap((fund) =>
    fund.exposure_pct === null
      ? []
      : fund.banking_groups
          .filter((group) => names.includes(group))
          .map((group) => ({
            fundId: fund.fund_id,
            fund: fund.name ?? `#${fund.fund_id}`,
            group,
            pct: fund.exposure_pct as number,
            amount: fund.exposure_eur,
          })),
  );
  const open = (name: string) => navigate(linkTo(`/saver/banks/${encodeURIComponent(name)}`, search));

  return (
    <div className="space-y-5">
      <PageTitle title={t.saver.title} subtitle={t.saver.subtitle} />
      <nav aria-label={t.saver.pickLabel} className="flex flex-wrap gap-2">
        {ranked.map((group) => (
          <button
            key={group.name}
            type="button"
            onClick={() => open(group.name)}
            className="rounded-full border border-line bg-surface px-3 py-1.5 text-sm text-ink hover:border-accent"
          >
            {group.name}
          </button>
        ))}
      </nav>
      <Warnings warnings={answer.warnings} />

      <div className="grid gap-5 lg:grid-cols-2">
        <Card>
          <CardTitle title={t.saver.rankingTitle} help={t.saver.rankingHelp} />
          <RankingBars
            kind="pct"
            label={t.saver.rankingTitle}
            onSelect={open}
            bars={ranked
              .filter((g) => g.exposure_pct !== null)
              .map((g) => ({
                id: g.name,
                label: g.name,
                value: g.exposure_pct,
                detail: `${formatCompact(g.exposure_eur, currency)} · ${g.funds} ${t.metric.funds.toLowerCase()}`,
              }))}
          />
        </Card>
        <Card>
          <CardTitle title={t.saver.bubblesTitle} help={t.saver.bubblesHelp} />
          <BankFundBubbles
            bubbles={bubbles}
            groups={names}
            currency={currency}
            label={t.saver.bubblesTitle}
            onSelect={(id) => navigate(linkTo(`/investor/funds/${id}`, search))}
          />
        </Card>
      </div>

      <Card>
        <CardTitle title={t.saver.groupsTable} help={t.saver.groupsHelp} />
        <GroupsTable groups={answer.data} currency={currency} csvName="banking-groups" />
      </Card>
    </div>
  );
}
