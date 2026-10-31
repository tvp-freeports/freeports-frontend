// The run record (`run.json`) field by field: every field the record holds is on the page, a few
// recognised forms — fingerprints, hashes, rows, verdicts — displayed more clearly
// (docs/profiles-and-views.md § Data & method).

import type { ReactNode } from "react";
import type { RunRecord as Record_ } from "~/api/types";
import { t } from "~/i18n";
import { fingerprintRows, humanize, isFingerprints, isObject, isScalar, tableColumns, verdictTone } from "~/record";
import Hash, { isHash } from "./Hash";
import { Card, CardTitle, Status } from "./primitives";

/** What the node checked, to mark it next to the recorded value. */
type Checked = { outputsVerified: string[] };

function Row({ label, children }: { label: string; children: ReactNode }) {
  return (
    <div className="grid gap-0.5 border-b border-line py-1.5 last:border-0 sm:grid-cols-[11rem_1fr] sm:gap-4">
      <dt className="text-sm text-muted">{label}</dt>
      <dd className="min-w-0 break-words text-sm text-ink">{children}</dd>
    </div>
  );
}

function Fields({ value, checked }: { value: Record<string, unknown>; checked: Checked }) {
  return (
    <dl>
      {Object.entries(value).map(([key, item]) => (
        <Row key={key} label={humanize(key)}>
          <Value name={key} value={item} checked={checked} />
        </Row>
      ))}
    </dl>
  );
}

function Fingerprints({ value }: { value: { declared: unknown; computed: unknown } }) {
  const rows = fingerprintRows(value);
  if (!rows.length) return <span className="text-muted">{t.record.none}</span>;
  return (
    <ul className="space-y-2">
      {rows.map((row) => (
        <li key={row.group} className="rounded-lg border border-line p-2">
          <div className="mb-1 flex flex-wrap items-center gap-2">
            <span className="font-medium">{row.group}</span>
            <Status tone={row.same ? "ok" : "warn"}>{row.same ? t.record.same : t.record.differ}</Status>
          </div>
          <div className="grid gap-x-3 text-xs sm:grid-cols-[6rem_1fr]">
            <span className="text-muted">{t.record.declared}</span>
            <Hash value={row.declared === null ? null : String(row.declared)} />
            <span className="text-muted">{t.record.computed}</span>
            <Hash value={row.computed === null ? null : String(row.computed)} />
          </div>
        </li>
      ))}
    </ul>
  );
}

function Table({ rows, columns, checked }: { rows: Record<string, unknown>[]; columns: string[]; checked: Checked }) {
  return (
    <div className="overflow-x-auto">
      <table className="w-full text-sm">
        <thead className="text-left text-xs text-muted">
          <tr>
            {columns.map((column) => (
              <th key={column} className="py-1 pr-3 font-medium">
                {humanize(column)}
              </th>
            ))}
          </tr>
        </thead>
        <tbody>
          {rows.map((row, index) => (
            <tr key={index} className="border-t border-line align-top">
              {columns.map((column) => (
                <td key={column} className="py-1 pr-3">
                  <Value name={column} value={row[column]} checked={checked} />
                </td>
              ))}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

/** `outputs`: each file with its recorded hash, and whether the node serves that very file. */
function Outputs({ value, checked }: { value: Record<string, unknown>; checked: Checked }) {
  return (
    <div className="overflow-x-auto">
      <table className="w-full text-sm">
        <thead className="text-left text-xs text-muted">
          <tr>
            <th className="py-1 pr-3 font-medium">{t.record.file}</th>
            <th className="py-1 pr-3 font-medium">{t.record.node}</th>
            <th className="py-1 font-medium">sha256</th>
          </tr>
        </thead>
        <tbody>
          {Object.entries(value).map(([file, hash]) => {
            const verified = checked.outputsVerified.includes(file);
            return (
              <tr key={file} className="border-t border-line align-top">
                <td className="py-1 pr-3">
                  <code className="text-ink">{file}</code>
                </td>
                <td className="py-1 pr-3">
                  <Status tone={verified ? "ok" : "neutral"}>{verified ? t.record.served : t.record.notServed}</Status>
                </td>
                <td className="py-1">
                  <Value name={file} value={hash} checked={checked} />
                </td>
              </tr>
            );
          })}
        </tbody>
      </table>
    </div>
  );
}

function Value({ name, value, checked }: { name: string; value: unknown; checked: Checked }): ReactNode {
  if (value === null || value === undefined) return <span className="text-muted">—</span>;
  if (isScalar(value)) {
    const tone = verdictTone(name, value);
    if (tone) return <Status tone={tone}>{String(value)}</Status>;
    if (name === "modified" && typeof value === "boolean") {
      return <Status tone={value ? "warn" : "ok"}>{value ? t.record.modified : t.record.unmodified}</Status>;
    }
    if (typeof value === "boolean") return <span>{value ? t.record.yes : t.record.no}</span>;
    if (typeof value === "number") return <span className="tabular">{value}</span>;
    if (isHash(value)) return <Hash value={value} />;
    if (name === "sign" || name === "content") {
      return (
        <details>
          <summary className="cursor-pointer text-xs text-accent-ink">{name === "sign" ? t.record.signature : t.record.text}</summary>
          <pre className="mt-1 overflow-x-auto rounded bg-plane p-2 text-xs text-ink-2">{value}</pre>
        </details>
      );
    }
    if (/^https?:\/\//.test(value)) {
      return (
        <a href={value} className="text-accent-ink hover:underline" target="_blank" rel="noreferrer">
          {value}
        </a>
      );
    }
    return <span>{value}</span>;
  }
  if (Array.isArray(value)) {
    if (!value.length) return <span className="text-muted">{t.record.none}</span>;
    if (value.every((item) => typeof item === "string")) return <span>{value.join(", ")}</span>;
    const columns = tableColumns(value);
    if (columns) return <Table rows={value as Record<string, unknown>[]} columns={columns} checked={checked} />;
    return (
      <ol className="space-y-2">
        {value.map((item, index) => (
          <li key={index} className="rounded-lg border border-line px-3 py-1">
            <Value name={name} value={item} checked={checked} />
          </li>
        ))}
      </ol>
    );
  }
  if (isFingerprints(value)) return <Fingerprints value={value} />;
  if (isObject(value)) {
    if (name === "outputs") return <Outputs value={value} checked={checked} />;
    return <Fields value={value} checked={checked} />;
  }
  return <span>{String(value)}</span>;
}

export default function RunRecord({ record, url, outputsVerified }: { record: Record_; url: string; outputsVerified: string[] }) {
  const checked = { outputsVerified };
  const scalars = Object.entries(record).filter(([, value]) => isScalar(value));
  const sections = Object.entries(record).filter(([, value]) => !isScalar(value));
  return (
    // Closed until the reader asks for the detail, and so is each of its sections.
    <Card>
      <details className="group">
        <summary className="cursor-pointer list-none">
          <CardTitle
            title={t.record.title}
            help={t.record.help}
            actions={
              <span className="text-sm text-accent-ink">
                <span className="group-open:hidden">{t.record.show}</span>
                <span className="hidden group-open:inline">{t.record.hide}</span>
              </span>
            }
          />
        </summary>
      <a href={url} className="text-sm text-accent-ink hover:underline" target="_blank" rel="noreferrer">
        {t.record.download}
      </a>
      <dl className="mb-4">
        {scalars.map(([key, value]) => (
          <Row key={key} label={humanize(key)}>
            <Value name={key} value={value} checked={checked} />
          </Row>
        ))}
      </dl>
      <div className="space-y-3">
        {sections.map(([key, value]) => (
          <details key={key} className="rounded-lg border border-line px-3 py-2">
            <summary className="cursor-pointer font-medium text-ink">
              {t.record.sections[key] ?? humanize(key)} <code className="ml-1 text-xs font-normal text-muted">{key}</code>
            </summary>
            <div className="mt-2">
              <Value name={key} value={value} checked={checked} />
            </div>
          </details>
        ))}
        <details className="rounded-lg border border-line px-3 py-2">
          <summary className="cursor-pointer font-medium text-ink">{t.record.raw}</summary>
          <pre className="mt-2 max-h-[32rem] overflow-auto rounded bg-plane p-2 text-xs text-ink-2">{JSON.stringify(record, null, 2)}</pre>
        </details>
      </div>
      </details>
    </Card>
  );
}
