// Small building blocks shared by every page.

import type { ReactNode } from "react";
import { t } from "~/i18n";

export function Card({ children, className = "" }: { children: ReactNode; className?: string }) {
  return (
    <section className={`rounded-xl border border-line bg-surface p-4 sm:p-5 ${className}`}>{children}</section>
  );
}

export function CardTitle({ title, help, actions }: { title: string; help?: ReactNode; actions?: ReactNode }) {
  return (
    <header className="mb-3 flex flex-wrap items-start justify-between gap-2">
      <div className="min-w-0">
        <h2 className="text-base font-semibold text-ink">{title}</h2>
        {help && <p className="mt-0.5 text-sm text-ink-2">{help}</p>}
      </div>
      {actions && <div className="flex shrink-0 items-center gap-2">{actions}</div>}
    </header>
  );
}

export function PageTitle({ title, subtitle, children }: { title: string; subtitle?: ReactNode; children?: ReactNode }) {
  return (
    <div className="mb-5 flex flex-wrap items-end justify-between gap-3">
      <div className="min-w-0">
        <h1 className="text-2xl font-semibold tracking-tight text-ink">{title}</h1>
        {subtitle && <div className="mt-1 text-sm text-ink-2">{subtitle}</div>}
      </div>
      {children}
    </div>
  );
}

export function Kpi({
  label,
  value,
  exactValue,
  note,
  help,
}: {
  label: string;
  value: string;
  exactValue?: string;
  note?: ReactNode;
  help?: string;
}) {
  return (
    <div className="rounded-xl border border-line bg-surface p-4" title={help}>
      <div className="text-xs font-medium uppercase tracking-wide text-muted">{label}</div>
      <div className="mt-1 text-2xl font-semibold text-ink" title={exactValue}>
        {value}
      </div>
      {note && <div className="mt-1 text-xs text-ink-2">{note}</div>}
    </div>
  );
}

export function Notice({ tone = "info", children }: { tone?: "info" | "warn"; children: ReactNode }) {
  const styles =
    tone === "warn" ? "border-warn/40 bg-warn-bg text-ink" : "border-line bg-plane text-ink-2";
  return (
    <div role={tone === "warn" ? "status" : undefined} className={`flex gap-2 rounded-lg border px-3 py-2 text-sm ${styles}`}>
      <span aria-hidden className={tone === "warn" ? "text-warn" : "text-muted"}>
        {tone === "warn" ? "▲" : "ⓘ"}
      </span>
      <div className="min-w-0">{children}</div>
    </div>
  );
}

/** A list, with its colour as a dot and its name as text, so identity never rests on colour alone. */
export function ListBadge({ name, color }: { name: string; color: string }) {
  return (
    <span className="inline-flex items-center gap-1 rounded-full border border-line px-2 py-0.5 text-xs text-ink-2">
      <span aria-hidden className="size-2 rounded-full" style={{ background: color }} />
      {name}
    </span>
  );
}

/** What a 503 means for a reader: this node lacks a file, and here is which. */
export function Unavailable({ reason }: { reason: string }) {
  return (
    <div className="rounded-lg border border-dashed border-line p-4 text-sm">
      <div className="font-medium text-ink">{t.state.unavailableTitle}</div>
      <p className="mt-1 text-ink-2">
        {t.state.unavailableBody} <span className="text-ink">{reason}</span>
      </p>
    </div>
  );
}

export function Empty({ children = t.state.empty }: { children?: ReactNode }) {
  return <p className="py-6 text-center text-sm text-muted">{children}</p>;
}

export function Warnings({ warnings }: { warnings: string[] }) {
  if (!warnings.length) return null;
  return (
    <Notice tone="warn">
      <ul className="space-y-0.5">
        {warnings.map((warning) => (
          <li key={warning}>{warning}</li>
        ))}
      </ul>
    </Notice>
  );
}

export const buttonClass =
  "inline-flex items-center gap-1 rounded-md border border-line bg-surface px-2.5 py-1.5 text-sm text-ink hover:bg-plane focus-visible:outline-2 focus-visible:outline-accent";

/** The note every incomplete EUR total carries (docs/profiles-and-views.md § Common rules). */
export function coverageNote(coverage: { without_adjusted_value: number }): string | undefined {
  return coverage.without_adjusted_value > 0 ? t.coverage.uncovered(coverage.without_adjusted_value) : undefined;
}

export type Tone = "ok" | "warn" | "critical" | "neutral";

const TONES: Record<Tone, { icon: string; className: string }> = {
  ok: { icon: "✓", className: "border-ok/30 bg-ok-bg text-ok" },
  warn: { icon: "▲", className: "border-warn/40 bg-warn-bg text-warn" },
  critical: { icon: "✗", className: "border-critical/40 bg-critical-bg text-critical" },
  neutral: { icon: "•", className: "border-line bg-plane text-ink-2" },
};

/** A short verdict — verified, modified, identical — as a coloured pill with its sign. */
export function Status({ tone, children }: { tone: Tone; children: ReactNode }) {
  const { icon, className } = TONES[tone];
  return (
    <span className={`inline-flex items-center gap-1 whitespace-nowrap rounded-full border px-2 py-px text-xs font-medium ${className}`}>
      <span aria-hidden>{icon}</span>
      {children}
    </span>
  );
}
