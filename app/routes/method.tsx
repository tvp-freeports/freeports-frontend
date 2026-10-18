// Data & method: the full traceability of the run, the metrics in plain words, the lists and
// the reports (docs/profiles-and-views.md § Data & method).

import { useEffect } from "react";
import { useLoaderData, useSearchParams } from "react-router";
import type { Route } from "./+types/method";
import { viewContext } from "~/api/context";
import { formatCount } from "~/format";
import { t } from "~/i18n";
import { Card, CardTitle, ListBadge, Notice, PageTitle } from "~/ui/primitives";
import { Code } from "~/ui/text";
import { useListColors, useShell } from "./shell";

export async function clientLoader({ request }: Route.ClientLoaderArgs) {
  const { api, lists, backend } = await viewContext(request);
  const [reports, listView] = await Promise.all([api.reports(lists), api.lists()]);
  return { reports, lists: listView, nodeUrl: backend.resolved.url };
}

export { default as ErrorBoundary } from "~/ui/RouteError";

export function meta() {
  return [{ title: `${t.method.title} · ${t.app.name}` }];
}

function Field({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <div className="grid gap-0.5 border-b border-line py-2 sm:grid-cols-[14rem_1fr] sm:gap-4">
      <dt className="text-sm text-muted">{label}</dt>
      <dd className="min-w-0 break-words text-sm text-ink">{children}</dd>
    </div>
  );
}

function Hash({ value }: { value: string | null | undefined }) {
  if (!value) return <span className="text-muted">{t.method.unknown}</span>;
  return (
    <code className="break-all text-xs text-ink-2" title={value}>
      {value}
    </code>
  );
}

export default function Method() {
  const { reports, lists, nodeUrl } = useLoaderData<typeof clientLoader>();
  const { trace } = useShell();
  const colorOf = useListColors();
  const [search] = useSearchParams();
  const focusReport = search.get("report");

  useEffect(() => {
    // Hash links arrive before the loader data renders the anchors.
    const id = decodeURIComponent(window.location.hash.slice(1));
    if (id) document.getElementById(id)?.scrollIntoView({ block: "center" });
  }, []);

  if (!trace) return null;
  const repo = trace.formats_repo;

  return (
    <div className="space-y-5">
      <PageTitle title={t.method.title} subtitle={t.method.subtitle} />

      <Card>
        <CardTitle title={t.method.traceTitle} />
        {!trace.recorded && (
          <div className="mb-3">
            <Notice tone="warn">{t.method.notRecorded}</Notice>
          </div>
        )}
        <dl>
          <Field label={t.method.formatsRepo}>
            {repo ? (
              <div className="space-y-0.5">
                <div>
                  {repo.url ? (
                    <a href={repo.url} className="text-accent-ink hover:underline" target="_blank" rel="noreferrer">
                      {repo.description ?? repo.url}
                    </a>
                  ) : (
                    (repo.description ?? t.method.unknown)
                  )}
                  {repo.version && <span className="ml-2 text-ink-2">{repo.version}</span>}
                </div>
                <div className="text-xs text-muted">
                  {t.method.validation} <Hash value={repo.validation_sha256} />
                </div>
              </div>
            ) : (
              <span className="text-muted">{t.method.unknown}</span>
            )}
          </Field>
          <Field label={t.method.inputDb}>
            <div className="space-y-0.5">
              <div>
                {trace.input_db.description ?? t.method.unknown}
                {trace.input_db.version && <span className="ml-2 text-ink-2">{trace.input_db.version}</span>}
              </div>
              {Object.entries(trace.input_db.sha256 ?? {}).map(([part, hash]) => (
                <div key={part} className="text-xs text-muted">
                  {part} <Hash value={hash as string | null} />
                </div>
              ))}
            </div>
          </Field>
          <Field label={t.method.consistent}>
            {trace.input_db.consistent ? t.method.consistentYes : <span className="text-warn">{t.method.consistentUnknown}</span>}
          </Field>
          <Field label={t.method.targetLists}>
            <ul className="space-y-1">
              {trace.target_lists.map((list) => (
                <li key={list.name} className="flex flex-wrap items-center gap-2">
                  <ListBadge name={list.name} color={colorOf(list.name)} />
                  <span className="text-ink-2">{[list.institution, list.date].filter(Boolean).join(", ")}</span>
                </li>
              ))}
            </ul>
          </Field>
          <Field label={t.method.marketValues}>
            {trace.market_values ? t.method.marketValuesValue(trace.market_values.currency, trace.market_values.date) : <span className="text-muted">{t.method.unknown}</span>}
          </Field>
          <Field label={t.method.freeports}>{trace.freeports_version ?? <span className="text-muted">{t.method.unknown}</span>}</Field>
          <Field label={t.method.generatedAt}>{trace.generated_at ?? <span className="text-muted">{t.method.unknown}</span>}</Field>
          <Field label={t.method.node}>
            <a href={`${nodeUrl}/`} className="text-accent-ink hover:underline" target="_blank" rel="noreferrer">
              {t.method.nodeDocs}
            </a>{" "}
            <span className="text-xs text-muted">{nodeUrl}</span>
          </Field>
          <Field label={t.method.sources}>
            <ul className="space-y-0.5 text-xs">
              {Object.entries(trace.sources).map(([name, location]) => (
                <li key={name}>
                  <span className="text-muted">{name}</span> <code className="break-all text-ink-2">{location ?? "—"}</code>
                </li>
              ))}
            </ul>
          </Field>
        </dl>
      </Card>

      <div className="grid gap-5 lg:grid-cols-2">
        <Card>
          <CardTitle title={t.method.additionalTitle} />
          <ul className="space-y-1.5 text-sm">
            {Object.entries(trace.additional_files).map(([file, present]) => (
              <li key={file} className="flex items-start gap-2">
                <span aria-hidden className={present ? "text-[#0ca30c]" : "text-warn"}>
                  {present ? "✓" : "▲"}
                </span>
                <span className="min-w-0">
                  <code className="text-ink">{file}</code>{" "}
                  <span className={present ? "text-muted" : "text-warn"}>{present ? t.method.present : t.method.missing}</span>
                  {t.additionalFiles[file] && <span className="block text-xs text-ink-2">{t.additionalFiles[file]}</span>}
                </span>
              </li>
            ))}
          </ul>
        </Card>
        <Card>
          <div id="warnings" />
          <CardTitle title={t.method.warningsTitle} />
          {trace.warnings.length ? (
            <ul className="space-y-1.5 text-sm text-ink-2">
              {trace.warnings.map((warning) => (
                <li key={warning} className="flex gap-2">
                  <span aria-hidden className="text-warn">▲</span>
                  <span>
                    <Code text={warning} />
                  </span>
                </li>
              ))}
            </ul>
          ) : (
            <p className="text-sm text-muted">{t.method.noWarnings}</p>
          )}
        </Card>
      </div>

      <Card>
        <CardTitle title={t.method.metricsTitle} />
        <dl className="grid gap-4 sm:grid-cols-2">
          {t.metricsExplained.map(([term, text]) => (
            <div key={term}>
              <dt className="font-medium text-ink">{term}</dt>
              <dd className="mt-0.5 text-sm text-ink-2">{text}</dd>
            </div>
          ))}
        </dl>
      </Card>

      <div className="grid gap-5 lg:grid-cols-2">
        <Card>
          <CardTitle title={t.method.listsTitle} />
          <table className="w-full text-sm">
            <tbody>
              {lists.data.map((list) => (
                <tr key={list.name} className="border-t border-line first:border-0">
                  <td className="py-1.5">
                    <ListBadge name={list.name} color={list.in_target ? colorOf(list.name) : "transparent"} />
                  </td>
                  <td className="py-1.5 text-ink-2">{[list.institution, list.date].filter(Boolean).join(", ")}</td>
                  <td className="tabular py-1.5 text-right text-ink-2">{t.lists.companies(list.companies)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </Card>
        <Card>
          <CardTitle title={t.method.reportsTitle} />
          <table className="w-full text-sm">
            <thead className="text-left text-xs text-muted">
              <tr>
                <th className="py-1.5 font-medium">{t.investor.fund.report}</th>
                <th className="py-1.5 font-medium">{t.columns.date}</th>
                <th className="py-1.5 font-medium">Format</th>
                <th className="py-1.5 text-right font-medium">{t.columns.funds}</th>
                <th className="py-1.5 text-right font-medium">{t.columns.holdings}</th>
              </tr>
            </thead>
            <tbody>
              {reports.data.map((report) => (
                <tr
                  key={report.report}
                  id={`report-${report.report}`}
                  className={`scroll-mt-24 border-t border-line ${report.report === focusReport ? "bg-accent/10" : ""}`}
                >
                  <td className="py-1.5 text-ink">{report.report}</td>
                  <td className="py-1.5 text-ink-2">{report.date ?? "—"}</td>
                  <td className="py-1.5 text-ink-2">{report.format ?? "—"}</td>
                  <td className="tabular py-1.5 text-right">{formatCount(report.funds)}</td>
                  <td className="tabular py-1.5 text-right">{formatCount(report.holdings)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </Card>
      </div>
    </div>
  );
}
