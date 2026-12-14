// Data & method: the full traceability of the run, the metrics in plain words, the lists and
// the reports (docs/profiles-and-views.md § Data & method).

import { useEffect } from "react";
import { Link, useLoaderData, useSearchParams } from "react-router";
import type { Route } from "./+types/method";
import { viewContext } from "~/api/context";
import { formatCount } from "~/format";
import { t } from "~/i18n";
import { linkTo } from "~/state";
import { identityColours, vouchersOf } from "~/grants";
import { AvatarStack } from "~/ui/grants";
import Hash from "~/ui/Hash";
import { Card, CardTitle, ListBadge, Notice, PageTitle, Status } from "~/ui/primitives";
import RunRecord from "~/ui/RunRecord";
import Signatures from "~/ui/Signatures";
import { Code } from "~/ui/text";
import { useListColors, useShell } from "./shell";

export async function clientLoader({ request }: Route.ClientLoaderArgs) {
  const { api, lists, backend } = await viewContext(request);
  const [reports, listView, record, grants] = await Promise.all([
    api.reports(lists),
    api.lists(),
    api.runRecord(),
    api.grantsOf("formats_repo"),
  ]);
  return { reports, lists: listView, record, grants, nodeUrl: backend.resolved.url };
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

function Modified({ modified }: { modified: boolean | null | undefined }) {
  if (modified === null || modified === undefined) return null;
  return modified ? (
    <span title={t.method.modifiedHelp}>
      <Status tone="warn">{t.method.modified}</Status> <span className="text-xs text-warn">{t.method.modifiedHelp}</span>
    </span>
  ) : (
    <Status tone="ok">{t.method.unmodified}</Status>
  );
}

/** A check of the node: its verdict as a coloured pill, then what it means. */
function Check({ tone, verdict, help }: { tone: "ok" | "warn" | "neutral"; verdict: string; help: string }) {
  return (
    <span className="flex flex-wrap items-center gap-2">
      <Status tone={tone}>{verdict}</Status>
      <span className={tone === "warn" ? "text-warn" : "text-ink-2"}>{help}</span>
    </span>
  );
}

export default function Method() {
  const { reports, lists, record, grants, nodeUrl } = useLoaderData<typeof clientLoader>();
  const people = grants ? identityColours(grants.contributors.map((c) => c.name)) : null;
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
  const runRecord = `${nodeUrl}/data/output/run`;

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
          <Field label={t.method.engine}>
            {trace.engine ? (
              <div className="space-y-0.5">
                <div className="flex flex-wrap items-center gap-2">
                  <span>
                    freeports <span className="text-ink-2">{trace.engine.version}</span>
                  </span>
                  {Object.entries(trace.engine.versions).map(([area, version]) => (
                    <span key={area} className="text-xs text-muted">
                      {t.method.areaVersion(area, version)}
                    </span>
                  ))}
                  <Modified modified={trace.engine.modified} />
                </div>
              </div>
            ) : (
              <span className="text-muted">{t.method.unknown}</span>
            )}
          </Field>
          <Field label={t.method.formatsRepo}>
            {repo ? (
              <div className="space-y-0.5">
                <div className="flex flex-wrap items-center gap-x-2 gap-y-1">
                  {repo.url ? (
                    <a href={repo.url} className="text-accent-ink hover:underline" target="_blank" rel="noreferrer">
                      {repo.description ?? repo.url}
                    </a>
                  ) : (
                    (repo.description ?? t.method.unknown)
                  )}
                  {repo.version && <span className="text-ink-2">{repo.version}</span>}
                  {Object.entries(repo.requires ?? {}).map(([area, version]) => (
                    <span key={area} className="text-xs text-muted">
                      {t.method.requiresArea(area, version)}
                    </span>
                  ))}
                  <Modified modified={repo.modified} />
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
                <span className="ml-2 text-xs text-muted">sha256</span>
              </div>
              {Object.entries(trace.input_db.sha256 ?? {}).map(([part, hash]) => (
                <div key={part} className="text-xs text-muted">
                  {part} <Hash value={hash as string | null} />
                </div>
              ))}
            </div>
          </Field>
          <Field label={t.method.consistency}>
            {trace.input_db.consistency === "verified" ? (
              <Check tone="ok" verdict={t.method.verified} help={t.method.consistencyVerified} />
            ) : trace.input_db.consistency === "declared" ? (
              <Check tone="warn" verdict={t.method.declared} help={t.method.consistencyDeclared} />
            ) : (
              <Check tone="neutral" verdict={t.method.notChecked} help={t.method.notRecordedHelp} />
            )}
          </Field>
          <Field label={t.method.outputs}>
            {trace.recorded ? (
              <div className="space-y-1">
                <Check tone="ok" verdict={t.method.verified} help={t.method.outputsVerified(trace.outputs_verified.length)} />
                <a href={runRecord} className="text-xs text-accent-ink hover:underline" target="_blank" rel="noreferrer">
                  {t.method.runRecord}
                </a>
              </div>
            ) : (
              <Check tone="neutral" verdict={t.method.notChecked} help={t.method.notRecordedHelp} />
            )}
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
          <Field label={t.method.generatedAt}>{trace.generated_at ?? <span className="text-muted">{t.method.unknown}</span>}</Field>
          {trace.recorded && (
            <Field label={t.method.signatures}>
              <Signatures signatures={trace.signatures} />
            </Field>
          )}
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
                <span aria-hidden className={present ? "text-ok" : "text-warn"}>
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

      {trace.grants.length > 0 && (
        <Card>
          <CardTitle title={t.grants.title} help={t.grants.subtitle} />
          <ul className="space-y-1.5 text-sm">
            {trace.grants.map((g) => (
              <li key={g.part} className="flex flex-wrap items-center gap-2">
                <Status tone={g.consistency === "verified" ? "ok" : g.consistency === "declared" ? "warn" : "neutral"}>
                  {g.consistency === "verified" ? t.method.verified : g.consistency === "declared" ? t.method.declared : t.method.notChecked}
                </Status>
                <Link to={linkTo("/grants", search, { part: g.part })} className="text-accent-ink hover:underline">
                  {t.grants.part[g.part] ?? g.part} {g.version}
                </Link>
                <span className="text-ink-2">{t.grants.footer(g.totals.grants, g.totals.contributors)}</span>
              </li>
            ))}
          </ul>
        </Card>
      )}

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
                {grants && <th className="py-1.5 pl-3 font-medium">{t.grants.vouchedColumn}</th>}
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
                  {grants && people && (
                    <td className="py-1.5 pl-3">
                      {report.format ? (
                        <Link to={linkTo("/grants", search, { part: "formats_repo", lens: "tree" })} className="inline-flex items-center gap-1">
                          <AvatarStack
                            names={vouchersOf(grants, report.format).map((v) => v.name)}
                            colours={people}
                            size={18}
                            detail={t.grants.vouchedHelp(report.format)}
                          />
                          {vouchersOf(grants, report.format).length === 0 && <span className="text-xs text-muted">—</span>}
                        </Link>
                      ) : (
                        "—"
                      )}
                    </td>
                  )}
                </tr>
              ))}
            </tbody>
          </table>
        </Card>
      </div>

      {record && <RunRecord record={record} url={runRecord} outputsVerified={trace.outputs_verified} />}
    </div>
  );
}
