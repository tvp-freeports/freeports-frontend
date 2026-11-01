// Accountability: who vouches for the parts behind the run — the read-only face of
// freeports-validate's grants, with freeports-validate-qt's lenses and vocabulary
// (docs/profiles-and-views.md § Accountability).

import { useMemo, useState } from "react";
import { Link, useLoaderData, useSearchParams } from "react-router";
import type { Route } from "./+types/grants";
import { viewContext } from "~/api/context";
import type { GrantsSummary, GrantsView } from "~/api/types";
import {
  DIMENSIONS,
  type Dimension,
  type Grant,
  type Group,
  type TreeNode,
  contributorOf,
  coverageRatio,
  grantVerdict,
  groupedFingerprint,
  identityColours,
  pageUrl,
  pivot,
  tree,
  worst,
} from "~/grants";
import { t } from "~/i18n";
import { linkTo } from "~/state";
import { checkCommands } from "~/check";
import { AvatarStack, Avatar, Command, CountBar, MethodologyTag, StateBadge } from "~/ui/grants";
import Hash from "~/ui/Hash";
import { Card, CardTitle, Notice, PageTitle, Status, buttonClass } from "~/ui/primitives";
import { Code } from "~/ui/text";
import { useShell } from "./shell";

export async function clientLoader({ request }: Route.ClientLoaderArgs) {
  const { api, backend } = await viewContext(request);
  const { data: parts } = await api.grants();
  const wanted = new URL(request.url).searchParams.get("part");
  const part = parts.find((p) => p.part === wanted) ?? parts[0] ?? null;
  const model = part ? await api.grantsOf(part.part) : null;
  return { parts, part, model, nodeUrl: backend.resolved.url };
}

export { default as ErrorBoundary } from "~/ui/RouteError";

export function meta() {
  return [{ title: `${t.grants.title} · ${t.app.name}` }];
}

const LENSES = ["pivot", "tree", "documents", "methodologies"] as const;
type Lens = (typeof LENSES)[number];

/** The colours of this part's contributors and methodologies, and who is in which document. */
function useIdentity(model: GrantsView) {
  return useMemo(
    () => ({
      people: identityColours(model.contributors.map((c) => c.name)),
      methods: identityColours(model.methodologies.map((m) => m.name)),
      urls: new Map(model.methodologies.map((m) => [m.name, pageUrl(m.uri)])),
    }),
    [model],
  );
}
type Identity = ReturnType<typeof useIdentity>;

export default function Grants() {
  const { parts, part, model, nodeUrl } = useLoaderData<typeof clientLoader>();
  const { trace } = useShell();
  const [search, setSearch] = useSearchParams();
  const lens: Lens = (LENSES as readonly string[]).includes(search.get("lens") ?? "") ? (search.get("lens") as Lens) : "pivot";
  const set = (key: string, value: string | null) => {
    const next = new URLSearchParams(search);
    if (value === null) next.delete(key);
    else next.set(key, value);
    setSearch(next, { replace: true, preventScrollReset: true });
  };

  if (!part || !model) {
    return (
      <div className="space-y-5">
        <PageTitle title={t.grants.title} subtitle={t.grants.subtitle} />
        <Card>
          <p className="text-sm text-ink">{t.grants.none}</p>
          <p className="mt-1 text-sm text-ink-2">
            <Code text={t.grants.noneHelp} />
          </p>
        </Card>
      </div>
    );
  }
  const repoUrl = part.part === "formats_repo" ? (trace?.formats_repo?.url ?? null) : null;

  return (
    <div className="space-y-5">
      <PageTitle title={t.grants.title} subtitle={t.grants.subtitle} />
      <Notice>{t.grants.asCollected(part.collected_at)}</Notice>

      {parts.length > 1 && (
        <nav aria-label={t.grants.title} className="flex flex-wrap gap-2">
          {parts.map((p) => (
            <Link
              key={p.part}
              to={linkTo("/grants", search, { part: p.part, lens: search.get("lens") })}
              aria-current={p.part === part.part ? "page" : undefined}
              className={`${buttonClass} ${p.part === part.part ? "border-accent text-accent-ink" : ""}`}
            >
              {t.grants.part[p.part] ?? p.part} {p.version && <span className="text-muted">{p.version}</span>}
            </Link>
          ))}
        </nav>
      )}

      <Summary part={part} model={model} />

      <Card>
        <div role="tablist" aria-label={t.grants.title} className="-mx-1 mb-3 flex gap-1 overflow-x-auto border-b border-line pb-2">
          {LENSES.map((name) => (
            <button
              key={name}
              type="button"
              role="tab"
              aria-selected={lens === name}
              onClick={() => set("lens", name === "pivot" ? null : name)}
              className={`whitespace-nowrap rounded-md px-3 py-1.5 text-sm ${
                lens === name ? "bg-accent/12 font-medium text-accent-ink" : "text-ink-2 hover:bg-plane hover:text-ink"
              }`}
            >
              {t.grants.lens[name]}
            </button>
          ))}
        </div>
        <p className="mb-3 text-sm text-ink-2">{t.grants.lensHelp[lens]}</p>
        {lens === "pivot" && <Pivot model={model} search={search} set={set} />}
        {lens === "tree" && <Tree model={model} />}
        {lens === "documents" && <Documents model={model} />}
        {lens === "methodologies" && <Methodologies model={model} />}
      </Card>

      <Card>
        <div id="check" />
        <CardTitle title={t.grants.checkTitle} help={part.version === null ? t.grants.checkOutputHelp : t.grants.checkHelp} />
        <Command>{checkCommands(part, model, nodeUrl, repoUrl).join("\n")}</Command>
      </Card>
    </div>
  );
}

function Summary({ part, model }: { part: GrantsSummary; model: GrantsView }) {
  const general = model.general_methodology;
  const ratio = coverageRatio(part.coverage);
  return (
    <Card>
      <CardTitle title={t.grants.part[part.part] ?? part.part} help={t.grants.partHelp[part.part]} />
      <dl className="grid gap-x-6 gap-y-3 text-sm sm:grid-cols-2">
        <Row label={t.grants.version}>{part.version ?? t.grants.noVersion}</Row>
        <Row label={t.grants.tied}>
          {part.consistency === "verified" ? (
            <Check tone="ok" verdict={t.method.verified} help={part.version === null ? t.grants.tiedVerifiedOutput : t.grants.tiedVerified} />
          ) : part.consistency === "declared" ? (
            <Check tone="warn" verdict={t.method.declared} help={t.grants.tiedDeclared} />
          ) : (
            <Check tone="neutral" verdict={t.method.notChecked} help={t.grants.tiedNone} />
          )}
        </Row>
        <Row label={t.grants.status}>
          <StateBadge value={part.status} word={t.grants.statusWord[part.status] ?? part.status} />
        </Row>
        <Row label={t.grants.coverage}>
          <span className="flex flex-wrap items-center gap-2">
            <CountBar
              counts={{ holds: part.coverage.granted, fails: 0, unknown: 0 }}
              candidates={Math.max(part.coverage.candidates - part.coverage.granted, 0)}
              width={120}
            />
            <span className="text-ink-2">
              {ratio === null ? "—" : `${Math.round(ratio * 100)}%`} · {t.grants.coverageValue(part.coverage.granted, part.coverage.candidates)}
            </span>
          </span>
        </Row>
        <Row label={t.grants.totalsLabel}>
          <span className="text-ink-2">
            {t.grants.totals(part.totals.grants, part.totals.files, part.totals.contributors, part.totals.methodologies)}
          </span>
        </Row>
        {general && (
          <Row label={t.grants.generalMethodology}>
            <span className="flex flex-wrap items-center gap-2">
              <StateBadge value={general.state} small />
              {pageUrl(general.uri) ? (
                <a href={pageUrl(general.uri)!} target="_blank" rel="noreferrer" className="text-accent-ink hover:underline">
                  {t.grants.published}
                </a>
              ) : (
                <span className="text-muted">{t.grants.notPublished}</span>
              )}
              <span className="text-xs text-muted">
                <Hash value={general.sha256} />
              </span>
            </span>
          </Row>
        )}
      </dl>
    </Card>
  );
}

function Row({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <div className="min-w-0">
      <dt className="text-xs text-muted">{label}</dt>
      <dd className="mt-0.5 min-w-0 break-words text-ink">{children}</dd>
    </div>
  );
}

function Check({ tone, verdict, help }: { tone: "ok" | "warn" | "neutral"; verdict: string; help: string }) {
  return (
    <span className="flex flex-wrap items-center gap-2">
      <Status tone={tone}>{verdict}</Status>
      <span className={tone === "warn" ? "text-warn" : "text-ink-2"}>{help}</span>
    </span>
  );
}

// --- the pivot ----------------------------------------------------------------------------------

/** A label of one dimension, the way the interface shows it everywhere. */
function Label({ kind, value, id, model }: { kind: Dimension; value: string; id: Identity; model: GrantsView }) {
  if (kind === "contributor") {
    const counted = model.contributors.find((c) => c.name === value)?.counted ?? true;
    return (
      <span className="inline-flex min-w-0 items-center gap-2">
        <Avatar name={value} colour={id.people.get(value) ?? "#607d8b"} />
        <span className="truncate text-ink">{value}</span>
        {!counted && (
          <span className="text-critical" title={t.grants.notCounted} aria-label={t.grants.notCounted}>
            ⊘
          </span>
        )}
      </span>
    );
  }
  if (kind === "methodology") return <MethodologyTag name={value} colour={id.methods.get(value) ?? "#607d8b"} showName />;
  return <code className="min-w-0 truncate text-[0.85em] text-ink" title={value}>{value}</code>;
}

const PAGE = 100;
/** A group with more grants than this starts closed: the reader opens what they look for. */
const OPEN_GRANTS = 20;

function Pivot({ model, search, set }: { model: GrantsView; search: URLSearchParams; set: (key: string, value: string | null) => void }) {
  const id = useIdentity(model);
  const first = (DIMENSIONS as string[]).includes(search.get("by") ?? "") ? (search.get("by") as Dimension) : "methodology";
  const wanted = search.get("then") as Dimension | null;
  const second = wanted && wanted !== first && DIMENSIONS.includes(wanted) ? wanted : DIMENSIONS.find((d) => d !== first)!;
  const third = DIMENSIONS.find((d) => d !== first && d !== second)!;
  const onlyProblems = search.get("problems") === "1";
  const [text, setText] = useState("");
  const [shown, setShown] = useState(PAGE);
  const groups = useMemo(() => pivot(model, first, second, { onlyProblems, text }), [model, first, second, onlyProblems, text]);

  return (
    <div className="space-y-3">
      <div className="flex flex-wrap items-end gap-3">
        <Choice label={t.grants.groupBy} value={first} onChange={(v) => set("by", v === "methodology" ? null : v)} options={DIMENSIONS} />
        <Choice
          label={t.grants.thenBy}
          value={second}
          onChange={(v) => set("then", v)}
          options={DIMENSIONS.filter((d) => d !== first)}
        />
        <label className="flex items-center gap-2 pb-1.5 text-sm text-ink-2">
          <input type="checkbox" checked={onlyProblems} onChange={(e) => set("problems", e.target.checked ? "1" : null)} />
          {t.grants.onlyProblems}
        </label>
        <input
          type="search"
          value={text}
          onChange={(e) => setText(e.target.value)}
          placeholder={t.grants.filter}
          aria-label={t.grants.filter}
          className="ml-auto min-w-0 rounded-md border border-line bg-surface px-2 py-1.5 text-sm text-ink"
        />
      </div>
      {groups.length === 0 ? (
        <p className="py-4 text-center text-sm text-muted">{t.grants.noGrants}</p>
      ) : (
        <ul className="divide-y divide-line rounded-lg border border-line">
          {groups.slice(0, shown).map((group) => (
            <li key={group.label}>
              <details open={groups.length <= 8}>
                <GroupSummary group={group} id={id} model={model} />
                <ul className="pb-2 pl-6">
                  {group.children.map((child) => (
                    <li key={child.label}>
                      <details open={group.children.length <= 4 && child.grants.length <= OPEN_GRANTS}>
                        <GroupSummary group={child} id={id} model={model} />
                        <ul className="pb-1 pl-6">
                          {child.grants.map((g) => (
                            <GrantRow key={`${g.document} ${g.methodology} ${g.path}`} grant={g} kind={third} id={id} model={model} />
                          ))}
                        </ul>
                      </details>
                    </li>
                  ))}
                </ul>
              </details>
            </li>
          ))}
        </ul>
      )}
      {groups.length > shown && (
        <button type="button" className={buttonClass} onClick={() => setShown(shown + PAGE)}>
          {t.grants.showMore(Math.min(PAGE, groups.length - shown))}
        </button>
      )}
    </div>
  );
}

function Choice({ label, value, options, onChange }: { label: string; value: string; options: Dimension[]; onChange: (v: Dimension) => void }) {
  return (
    <label className="flex flex-col text-xs text-muted">
      {label}
      <select
        value={value}
        onChange={(e) => onChange(e.target.value as Dimension)}
        className="mt-0.5 rounded-md border border-line bg-surface px-2 py-1.5 text-sm text-ink"
      >
        {options.map((d) => (
          <option key={d} value={d}>
            {t.grants.dimension[d]}
          </option>
        ))}
      </select>
    </label>
  );
}

function GroupSummary({ group, id, model }: { group: Group; id: Identity; model: GrantsView }) {
  return (
    <summary className="flex cursor-pointer items-center gap-3 px-3 py-2 text-sm hover:bg-plane">
      <span className="flex min-w-0 flex-1 overflow-hidden">
        <Label kind={group.kind} value={group.label} id={id} model={model} />
      </span>
      <CountBar counts={group.counts} />
      <span className="tabular w-10 text-right text-xs text-muted">{group.grants.length}</span>
    </summary>
  );
}

function GrantRow({ grant, kind, id, model }: { grant: Grant; kind: Dimension; id: Identity; model: GrantsView }) {
  const verdict = grantVerdict(grant);
  const document = contributorOf(model, grant.document);
  const detail =
    grant.state !== "current" ? grant.state : document && !document.counted ? t.grants.notCounted : undefined;
  return (
    <li className="flex items-center gap-2 py-1 text-sm">
      <StateBadge value={verdict} word={t.grants.verdict[verdict]} detail={detail} small />
      {grant.in_scope === false && <StateBadge value="warning" word={t.grants.outside} small />}
      <span className="min-w-0 flex-1">
        <Label kind={kind} value={kind === "file" ? grant.path : kind === "contributor" ? grant.contributor : grant.methodology} id={id} model={model} />
      </span>
      <span className="hidden font-mono text-xs text-muted sm:inline" title={`${t.grants.recorded} ${grant.sha256}`}>
        {grant.sha256.slice(0, 12)}
      </span>
    </li>
  );
}

// --- the repository tree ------------------------------------------------------------------------

function Tree({ model }: { model: GrantsView }) {
  const id = useIdentity(model);
  const root = useMemo(() => tree(model), [model]);
  return (
    <ul className="rounded-lg border border-line py-1 text-sm">
      {root.children.map((node) => (
        <TreeItem key={node.path} node={node} depth={0} id={id} model={model} />
      ))}
    </ul>
  );
}

function TreeItem({ node, depth, id, model }: { node: TreeNode; depth: number; id: Identity; model: GrantsView }) {
  const indent = { paddingLeft: `${0.75 + depth * 1.1}rem` };
  if (node.children.length) {
    return (
      <li>
        <details open={depth < 1}>
          <summary className="flex cursor-pointer items-center gap-2 py-1 pr-3 hover:bg-plane" style={indent}>
            <span aria-hidden className="text-muted">
              ▸
            </span>
            <span className="min-w-0 flex-1 truncate text-ink">{node.name}/</span>
            <CountBar counts={node.counts} candidates={node.candidates} />
            <span className="tabular w-10 text-right text-xs text-muted">{node.grants.length}</span>
          </summary>
          <ul>
            {node.children.map((child) => (
              <TreeItem key={child.path} node={child} depth={depth + 1} id={id} model={model} />
            ))}
          </ul>
        </details>
      </li>
    );
  }
  const verdicts = node.grants.map((g) => grantVerdict(g));
  const verdict = worst(verdicts);
  const people = [...new Set(node.grants.map((g) => g.contributor))];
  const methods = [...new Set(node.grants.map((g) => g.methodology))];
  return (
    <li
      className={`flex items-center gap-2 py-1 pr-3 ${node.candidate ? "opacity-55" : ""}`}
      style={{ ...indent, paddingLeft: `calc(${indent.paddingLeft} + 1rem)` }}
      title={node.candidate ? t.grants.candidate : undefined}
    >
      {verdict ? <StateBadge value={verdict} word={t.grants.verdict[verdict]} small /> : <StateBadge value={null} word={t.grants.notGranted} small />}
      {node.grants.some((g) => g.in_scope === false) && <StateBadge value="warning" word={t.grants.outside} small />}
      <code className="min-w-0 flex-1 truncate text-[0.85em] text-ink" title={node.path}>
        {node.name}
      </code>
      <span className="inline-flex items-center gap-1">
        {methods.map((m) => (
          <MethodologyTag key={m} name={m} colour={id.methods.get(m) ?? "#607d8b"} size={16} />
        ))}
      </span>
      <AvatarStack names={people} colours={id.people} size={18} />
    </li>
  );
}

// --- the documents ------------------------------------------------------------------------------

function Documents({ model }: { model: GrantsView }) {
  const id = useIdentity(model);
  return (
    <div className="overflow-x-auto">
      <table className="w-full text-sm">
        <thead className="text-left text-xs text-muted">
          <tr>
            <th className="py-1.5 pr-3 font-medium">{t.grants.contributor}</th>
            <th className="py-1.5 pr-3 font-medium">{t.grants.signature}</th>
            <th className="py-1.5 pr-3 font-medium">{t.grants.documentVersion}</th>
            <th className="py-1.5 pr-3 font-medium">{t.grants.counted}</th>
            <th className="py-1.5 pr-3 text-right font-medium">{t.grants.grantsColumn}</th>
            <th className="py-1.5 font-medium">{t.grants.methodologiesColumn}</th>
          </tr>
        </thead>
        <tbody>
          {model.contributors.map((c) => (
            <tr key={c.document} className="border-t border-line align-top">
              <td className="py-2 pr-3">
                <div className="flex items-center gap-2">
                  <Avatar name={c.name} colour={id.people.get(c.name) ?? "#607d8b"} />
                  <div className="min-w-0">
                    <div className="text-ink">
                      {c.name} <span className="text-ink-2">&lt;{c.email}&gt;</span>
                    </div>
                    <div className="font-mono text-xs text-muted" title={t.grants.key}>
                      {groupedFingerprint(c.pubkey_id)}
                    </div>
                    <div className="text-xs text-muted">
                      {t.grants.document} <code>{c.document}</code>
                    </div>
                  </div>
                </div>
              </td>
              <td className="py-2 pr-3">
                <div className="space-y-1">
                  <StateBadge value={c.signature} />
                  {c.schema === "invalid" && <StateBadge value="invalid" word={t.grants.schemaInvalid} small />}
                  {c.signed_at && <div className="text-xs text-muted">{c.signed_at}</div>}
                  <div>
                    <StateBadge
                      value={c.signer_key ?? "unknown"}
                      word={c.signer_key ? t.grants.keyWord(c.signer_key) : t.grants.signerKeyMissing}
                      detail={t.grants.signerKey}
                      small={false}
                    />
                  </div>
                </div>
              </td>
              <td className="py-2 pr-3">
                <StateBadge value={c.version} />
              </td>
              <td className="py-2 pr-3">
                {c.counted ? (
                  <StateBadge value="holds" word={t.record.yes} small />
                ) : (
                  <span className="text-critical" title={t.grants.notCounted} aria-label={t.grants.notCounted}>
                    ⊘
                  </span>
                )}
              </td>
              <td className="tabular py-2 pr-3 text-right">{model.grants.filter((g) => g.document === c.document).length}</td>
              <td className="py-2">
                <span className="inline-flex flex-wrap gap-1">
                  {c.methodologies.map((m) => {
                    return <MethodologyTag key={m} name={m} colour={id.methods.get(m) ?? "#607d8b"} size={18} href={id.urls.get(m)} />;
                  })}
                </span>
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

// --- the methodologies --------------------------------------------------------------------------

function Methodologies({ model }: { model: GrantsView }) {
  const id = useIdentity(model);
  return (
    <ul className="space-y-4">
      {model.methodologies.map((m) => {
        const url = pageUrl(m.uri);
        const grants = model.grants.filter((g) => g.methodology === m.name);
        const counts = { holds: 0, fails: 0, unknown: 0 };
        for (const g of grants) {
          const v = grantVerdict(g);
          if (v !== "warning") counts[v] += 1;
        }
        const granted = new Set(grants.map((g) => g.path));
        const left = (m.candidates ?? []).filter((path) => !granted.has(path)).length;
        return (
          <li key={m.name} className="rounded-lg border border-line p-3">
            <div className="flex flex-wrap items-center gap-3">
              <MethodologyTag name={m.name} colour={id.methods.get(m.name) ?? "#607d8b"} showName size={22} href={url} />
              <StateBadge value={m.state} small />
              <CountBar counts={counts} candidates={left} />
              <span className="text-xs text-muted">{t.grants.footer(grants.length, new Set(grants.map((g) => g.contributor)).size)}</span>
            </div>
            <div className="mt-1 text-xs text-muted">
              {url ? (
                <a href={url} target="_blank" rel="noreferrer" className="text-accent-ink hover:underline">
                  {t.grants.published}
                </a>
              ) : m.origin === "internal" && m.uri ? (
                t.grants.carried(m.uri)
              ) : (
                t.grants.notPublished
              )}{" "}
              · <Hash value={m.sha256} />
            </div>
            <div className="mt-2 text-sm">
              <div className="text-xs text-muted">{t.grants.declaredPaths}</div>
              {m.patterns.length ? (
                <ul className="mt-1 space-y-1">
                  {m.patterns.map((p) => (
                    <li key={p.pattern}>
                      <code className="text-ink">{p.pattern}</code>
                      {p.prose && <p className="text-xs text-ink-2">{p.prose.split("\n\n")[0]}</p>}
                    </li>
                  ))}
                </ul>
              ) : (
                <p className="text-xs text-ink-2">{t.grants.noDeclaredPaths}</p>
              )}
            </div>
            {m.adoptions.length > 0 && (
              <div className="mt-2">
                <div className="text-xs text-muted">{t.grants.adoptedBy}</div>
                <ul className="mt-1 flex flex-wrap gap-3">
                  {m.adoptions.map((a) => (
                    <li key={a.document} className="flex items-center gap-1.5 text-sm">
                      <Avatar name={a.contributor} colour={id.people.get(a.contributor) ?? "#607d8b"} size={20} />
                      <span className="text-ink-2">{a.contributor}</span>
                      <StateBadge value={a.state} small />
                    </li>
                  ))}
                </ul>
              </div>
            )}
          </li>
        );
      })}
    </ul>
  );
}
