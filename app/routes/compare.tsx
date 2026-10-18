// Compare 2–5 funds or 2–5 banking groups (docs/profiles-and-views.md § Compare). The picked
// items live in the URL (`kind`, repeated `item`) so a comparison can be shared.

import { useLoaderData, useSearchParams } from "react-router";
import type { Route } from "./+types/compare";
import { viewContext } from "~/api/context";
import { optional } from "~/api/client";
import type { FundView } from "~/api/types";
import { GroupedBars, SharedHeatmap } from "~/charts/charts";
import { colorFor, useChartTheme } from "~/charts/palette";
import { exact, formatCompact, formatCount, formatPct } from "~/format";
import { t } from "~/i18n";
import { byCompany, sharedCompanies } from "~/select";
import { downloadCsv, toCsv } from "~/csv";
import FundSearch from "~/ui/FundSearch";
import { buttonClass, Card, CardTitle, Empty, Notice, PageTitle, Unavailable } from "~/ui/primitives";
import { useAdjusted } from "./shell";

const MAX = 5;
type Kind = "funds" | "banks";

export async function clientLoader({ request }: Route.ClientLoaderArgs) {
  const { api, lists, url } = await viewContext(request);
  const kind: Kind = url.searchParams.get("kind") === "banks" ? "banks" : "funds";
  const picked = [...new Set(url.searchParams.getAll("item"))].slice(0, MAX);

  if (kind === "funds") {
    const funds = await api.funds(lists);
    const ids = picked.map(Number).filter((id) => funds.data.some((f) => f.fund_id === id));
    const holdings = await Promise.all(ids.map((id) => api.holdings(id, lists)));
    const items = ids.map((id, i) => {
      const fund = funds.data.find((f) => f.fund_id === id) as FundView;
      return {
        key: String(id),
        name: fund.name ?? `#${id}`,
        fund,
        companies: new Map(byCompany(holdings[i].data).map((c) => [c.name, c.holdings > c.uncovered ? c.amount : null])),
      };
    });
    return { kind, lists: funds.lists, funds: funds.data, groups: null, unavailable: null, fundItems: items, groupItems: [] };
  }

  const groups = await optional(api.bankingGroups(lists));
  if (!groups.ok) return { kind, lists: [], funds: [], groups: null, unavailable: groups.reason, fundItems: [], groupItems: [] };
  const names = picked.filter((name) => groups.value.data.some((g) => g.name === name));
  const details = await Promise.all(names.map((name) => api.bankingGroup(name, lists)));
  const groupItems = details.map((detail) => ({
    key: detail.data.name,
    name: detail.data.name,
    group: detail.data,
    companies: new Map(detail.data.top_companies.map((c) => [c.name, c.exposure_eur])),
  }));
  return { kind, lists: groups.value.lists, funds: [], groups: groups.value.data, unavailable: null, fundItems: [], groupItems };
}

export { default as ErrorBoundary } from "~/ui/RouteError";

export function meta() {
  return [{ title: `${t.compare.title} · ${t.app.name}` }];
}

interface Row {
  key: string;
  name: string;
  pct: number | null;
  eur: number | null;
  net: number | null;
  holdings: number;
  companies: number;
  funds: number | null;
  byList: Record<string, { exposure_pct: number | null } | undefined>;
  companiesHeld: Map<string, number | null>;
}

export default function Compare() {
  const data = useLoaderData<typeof clientLoader>();
  const [search, setSearch] = useSearchParams();
  const { currency } = useAdjusted();
  const theme = useChartTheme();
  const kind = data.kind;

  function setItems(next: string[], nextKind: Kind = kind) {
    setSearch((current) => {
      const params = new URLSearchParams(current);
      params.set("kind", nextKind);
      params.delete("item");
      for (const item of next) params.append("item", item);
      return params;
    });
  }
  const pickedKeys = kind === "funds" ? data.fundItems.map((i) => i.key) : data.groupItems.map((i) => i.key);
  const add = (key: string) => !pickedKeys.includes(key) && pickedKeys.length < MAX && setItems([...pickedKeys, key]);
  const remove = (key: string) => setItems(pickedKeys.filter((k) => k !== key));

  const rows: Row[] =
    kind === "funds"
      ? data.fundItems.map(({ key, name, fund, companies }) => ({
          key,
          name,
          pct: fund.exposure_pct,
          eur: fund.exposure_eur,
          net: fund.total_net_assets_eur,
          holdings: fund.holdings,
          companies: fund.companies,
          funds: null,
          byList: fund.by_list,
          companiesHeld: companies,
        }))
      : data.groupItems.map(({ key, name, group, companies }) => ({
          key,
          name,
          pct: group.exposure_pct,
          eur: group.exposure_eur,
          net: group.total_net_assets_eur,
          holdings: group.holdings,
          companies: group.companies,
          funds: group.funds,
          byList: group.by_list,
          companiesHeld: companies,
        }));
  const color = (i: number) => colorFor(theme, i);
  const shared = sharedCompanies(rows.map((r) => r.companiesHeld));

  const metrics: { label: string; value: (r: Row) => string; exactValue: (r: Row) => number | null }[] = [
    { label: t.metric.exposurePct, value: (r) => formatPct(r.pct), exactValue: (r) => r.pct },
    { label: `${t.metric.exposureEur} (${currency})`, value: (r) => formatCompact(r.eur, currency), exactValue: (r) => r.eur },
    { label: `${t.metric.netAssets} (${currency})`, value: (r) => formatCompact(r.net, currency), exactValue: (r) => r.net },
    ...(kind === "banks" ? [{ label: t.metric.funds, value: (r: Row) => formatCount(r.funds), exactValue: (r: Row) => r.funds }] : []),
    { label: t.metric.holdings, value: (r) => formatCount(r.holdings), exactValue: (r) => r.holdings },
    { label: t.metric.companies, value: (r) => formatCount(r.companies), exactValue: (r) => r.companies },
    ...data.lists.map((list) => ({
      label: `${t.metric.exposurePct} · ${list}`,
      value: (r: Row) => formatPct(r.byList[list]?.exposure_pct ?? null),
      exactValue: (r: Row) => r.byList[list]?.exposure_pct ?? null,
    })),
  ];

  function exportCsv() {
    const csv = toCsv(
      [t.compare.metric, ...rows.map((r) => r.name)],
      metrics.map((m) => [m.label, ...rows.map((r) => m.exactValue(r))]),
    );
    downloadCsv(`compare-${kind}.csv`, csv);
  }

  return (
    <div className="space-y-5">
      <PageTitle title={t.compare.title} subtitle={t.compare.subtitle}>
        <div role="tablist" className="flex rounded-lg border border-line bg-surface p-0.5">
          {(["funds", "banks"] as const).map((k) => (
            <button
              key={k}
              role="tab"
              aria-selected={kind === k}
              type="button"
              onClick={() => kind !== k && setItems([], k)}
              className={`rounded-md px-3 py-1.5 text-sm ${kind === k ? "bg-accent text-white" : "text-ink-2 hover:text-ink"}`}
            >
              {k === "funds" ? t.compare.kindFunds : t.compare.kindBanks}
            </button>
          ))}
        </div>
      </PageTitle>

      {data.unavailable ? (
        <Unavailable reason={data.unavailable} />
      ) : (
        <Card>
          <div className="flex flex-wrap items-center gap-2">
            {rows.map((row, i) => (
              <span key={row.key} className="inline-flex items-center gap-2 rounded-full border border-line py-1 pl-3 pr-1 text-sm text-ink">
                <span aria-hidden className="size-2.5 rounded-full" style={{ background: color(i) }} />
                {row.name}
                <button
                  type="button"
                  onClick={() => remove(row.key)}
                  aria-label={t.compare.remove(row.name)}
                  className="grid size-6 place-items-center rounded-full text-muted hover:bg-plane hover:text-ink"
                >
                  ×
                </button>
              </span>
            ))}
          </div>
          <div className="mt-3 max-w-xl">
            {pickedKeys.length >= MAX ? (
              <p className="text-sm text-muted">{t.compare.max(MAX)}</p>
            ) : kind === "funds" ? (
              <FundSearch
                label={t.compare.add}
                funds={data.funds.filter((f) => !pickedKeys.includes(String(f.fund_id)))}
                onPick={(fund) => add(String(fund.fund_id))}
              />
            ) : (
              <div className="flex flex-wrap gap-2">
                {(data.groups ?? [])
                  .filter((g) => !pickedKeys.includes(g.name))
                  .map((g) => (
                    <button key={g.name} type="button" onClick={() => add(g.name)} className={buttonClass}>
                      + {g.name}
                    </button>
                  ))}
              </div>
            )}
          </div>
        </Card>
      )}

      {!data.unavailable && rows.length < 2 && (
        <Card>
          <Empty>{t.compare.pickMore}</Empty>
        </Card>
      )}

      {rows.length >= 2 && (
        <>
          <Card>
            <CardTitle title={t.compare.headlineTitle} actions={<button type="button" className={buttonClass} onClick={exportCsv}>{t.table.export}</button>} />
            <div className="overflow-x-auto">
              <table className="w-full text-sm">
                <thead>
                  <tr className="text-left text-xs text-muted">
                    <th className="py-2 pr-3 font-medium">{t.compare.metric}</th>
                    {rows.map((row, i) => (
                      <th key={row.key} className="px-3 py-2 text-right font-medium text-ink">
                        <span className="inline-flex items-center gap-1.5">
                          <span aria-hidden className="size-2 rounded-full" style={{ background: color(i) }} />
                          {row.name}
                        </span>
                      </th>
                    ))}
                  </tr>
                </thead>
                <tbody>
                  {metrics.map((m, index) => (
                    <tr key={m.label} className="border-t border-line">
                      <th scope="row" className={`py-2 pr-3 text-left font-normal text-ink-2 ${index === 0 ? "font-medium text-ink" : ""}`}>
                        {m.label}
                      </th>
                      {rows.map((row) => (
                        <td key={row.key} className={`tabular px-3 py-2 text-right ${index === 0 ? "text-lg font-semibold" : ""}`} title={exact(m.exactValue(row))}>
                          {m.value(row)}
                        </td>
                      ))}
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </Card>

          {data.lists.length > 1 && (
            <Card>
              <CardTitle title={t.compare.perListTitle} help={t.compare.perListHelp} />
              <GroupedBars
                label={t.compare.perListTitle}
                groups={data.lists}
                series={rows.map((row, i) => ({
                  name: row.name,
                  color: color(i),
                  values: data.lists.map((list) => row.byList[list]?.exposure_pct ?? null),
                }))}
              />
            </Card>
          )}

          <Card>
            <CardTitle title={t.compare.sharedTitle} help={t.compare.sharedHelp(rows.length)} />
            {shared.rows.length ? (
              <>
                {shared.total > shared.rows.length && <p className="mb-2 text-xs text-muted">{t.compare.sharedTop(shared.rows.length, shared.total)}</p>}
                <SharedHeatmap label={t.compare.sharedTitle} items={rows.map((r) => r.name)} rows={shared.rows} currency={currency} />
              </>
            ) : (
              <Notice>{t.state.empty}</Notice>
            )}
          </Card>
        </>
      )}
    </div>
  );
}

