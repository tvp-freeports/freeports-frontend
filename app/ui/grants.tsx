// The visual vocabulary of grants, freeports-validate-qt's: a state is a mark in a circle — filled
// when it holds or could not be looked at, hollow (a thick ring on a faint tint) when it does not
// hold, a thin ring for a warning — so shape, not colour alone, tells them apart; a contributor is
// a round badge with initials, a methodology a square one; a count bar hatches what does not hold.
// The words are on hover and for screen readers (docs/profiles-and-views.md § Accountability).

import type { ReactNode } from "react";
import { Link } from "react-router";
import type { GrantsView } from "~/api/types";
import { type Counts, type Verdict, identityColours, initials, verdictOf, vouchersOf } from "~/grants";
import { t } from "~/i18n";

const MARKS: Record<Verdict, string> = { holds: "✓", fails: "✗", unknown: "?", warning: "!" };

/** The tone of each verdict, as the page's tokens. */
const COLOUR: Record<Verdict, string> = {
  holds: "var(--ok)",
  fails: "var(--critical)",
  unknown: "var(--warn)",
  warning: "var(--warn)",
};

/** A word of the model (`current`, `invalid`, `holds`, …) as its mark; `word` shown beside it
 *  unless `small`, and always on hover with `detail`. */
export function StateBadge({
  value,
  word,
  small = false,
  detail,
}: {
  value: string | null | undefined;
  word?: string;
  small?: boolean;
  detail?: string;
}) {
  const verdict = verdictOf(value);
  const said = word ?? value ?? "—";
  const title = [said, verdict ? t.grants.verdict[verdict] : null, detail].filter(Boolean).join(" — ");
  const size = small ? 16 : 18;
  const colour = verdict ? COLOUR[verdict] : "var(--muted)";
  const hollow = verdict === "fails";
  const outlined = verdict === "warning" || verdict === null;
  return (
    <span className="inline-flex items-center gap-1.5 align-middle" title={title} role="img" aria-label={title}>
      <span
        aria-hidden
        className="grid shrink-0 place-items-center rounded-full font-bold leading-none"
        style={{
          width: size,
          height: size,
          fontSize: size * 0.62,
          background: hollow ? `color-mix(in srgb, ${colour} 16%, transparent)` : outlined ? "transparent" : colour,
          border: hollow ? `2px solid ${colour}` : outlined ? `1.5px solid ${colour}` : "none",
          color: hollow || outlined ? colour : "var(--surface)",
        }}
      >
        {verdict ? MARKS[verdict] : "–"}
      </span>
      {!small && (
        <span className="text-xs font-semibold" style={{ color: colour }}>
          {said}
        </span>
      )}
    </span>
  );
}

/** A contributor: a round badge in their colour with their initials; the name on hover. */
export function Avatar({ name, colour, size = 22, detail }: { name: string; colour: string; size?: number; detail?: string }) {
  const title = detail ? `${name} — ${detail}` : name;
  return (
    <span
      title={title}
      role="img"
      aria-label={title}
      className="inline-grid shrink-0 place-items-center rounded-full font-bold text-white"
      style={{ width: size, height: size, background: colour, fontSize: size * 0.42, boxShadow: "0 0 0 1.5px var(--surface)" }}
    >
      {initials(name)}
    </span>
  );
}

/** Several contributors, overlapping: "who vouches for this". */
export function AvatarStack({ names, colours, size = 20, detail }: { names: string[]; colours: Map<string, string>; size?: number; detail?: string }) {
  return (
    <span className="inline-flex items-center">
      {names.map((name, i) => (
        <span key={name} style={{ marginLeft: i ? -5 : 0 }}>
          <Avatar name={name} colour={colours.get(name) ?? "#607d8b"} size={size} detail={detail} />
        </span>
      ))}
    </span>
  );
}

/** A methodology: a square badge (never taken for a contributor's round one), its name beside it
 *  with `showName`. */
export function MethodologyTag({
  name,
  colour,
  size = 20,
  showName = false,
  href,
}: {
  name: string;
  colour: string;
  size?: number;
  showName?: boolean;
  href?: string | null;
}) {
  const square = (
    <span
      title={showName ? undefined : name}
      aria-hidden={showName}
      className="inline-grid shrink-0 place-items-center rounded font-bold text-white"
      style={{ width: size, height: size, background: colour, fontSize: size * 0.42 }}
    >
      {initials(name, { skipMinor: true })}
    </span>
  );
  const label = showName ? <span className="min-w-0 truncate text-sm text-ink">{name}</span> : null;
  const body = (
    <span className="inline-flex min-w-0 items-center gap-1.5" aria-label={t.grants.methodologyLabel(name)} role="img">
      {square}
      {label}
    </span>
  );
  return href ? (
    <a href={href} target="_blank" rel="noreferrer" className="hover:underline">
      {body}
    </a>
  ) : (
    body
  );
}

/** How many grants hold, do not hold (hatched) and could not be looked at, as one bar with a hair
 *  between parts; `candidates` adds an empty part for what nobody granted. */
export function CountBar({ counts, candidates = 0, width = 96 }: { counts: Counts; candidates?: number; width?: number }) {
  const parts: { n: number; colour: string; hatched?: boolean; empty?: boolean; word: string }[] = [
    { n: counts.holds, colour: "var(--ok)", word: t.grants.verdict.holds },
    { n: counts.fails, colour: "var(--critical)", hatched: true, word: t.grants.verdict.fails },
    { n: counts.unknown, colour: "var(--warn)", word: t.grants.verdict.unknown },
    { n: candidates, colour: "transparent", empty: true, word: t.grants.notGranted },
  ].filter((p) => p.n > 0);
  const total = parts.reduce((sum, p) => sum + p.n, 0);
  const title = parts.map((p) => `${p.n} ${p.word}`).join(", ");
  if (!total) return null;
  return (
    <span
      role="img"
      aria-label={title}
      title={title}
      className="inline-flex h-2.5 shrink-0 gap-px overflow-hidden rounded-sm border border-line"
      style={{ width }}
    >
      {parts.map((p) => (
        <span
          key={p.word}
          style={{
            flexGrow: p.n,
            flexBasis: 0,
            background: p.hatched
              ? `repeating-linear-gradient(45deg, ${p.colour} 0 1.5px, color-mix(in srgb, ${p.colour} 30%, transparent) 1.5px 4px)`
              : p.colour,
          }}
        />
      ))}
    </span>
  );
}

/** A labelled command to type, selectable whole. */
export function Command({ children }: { children: ReactNode }) {
  return (
    <pre className="overflow-x-auto rounded-md border border-line bg-plane px-3 py-2 text-xs text-ink">
      <code className="select-all">{children}</code>
    </pre>
  );
}

/** Who vouches for how reports of `format` are read — the bridge from a figure to the people who
 *  answer for its extraction: each contributor with a grant on the format's test outputs. */
export function FormatVouchers({ format, model, to }: { format: string; model: GrantsView; to: string }) {
  const vouchers = vouchersOf(model, format);
  const colours = identityColours(model.contributors.map((c) => c.name));
  return (
    <div className="flex flex-wrap items-center gap-x-4 gap-y-2 text-sm">
      {vouchers.length === 0 ? (
        <span className="text-ink-2">{t.grants.vouchedNone(format)}</span>
      ) : (
        vouchers.map((v) => (
          <span key={v.name} className="inline-flex items-center gap-1.5">
            <Avatar name={v.name} colour={colours.get(v.name) ?? "#607d8b"} />
            <span className="text-ink">{v.name}</span>
            <StateBadge value={v.verdict} word={t.grants.verdict[v.verdict]} small />
            <span className="text-xs text-muted">{v.grants}</span>
          </span>
        ))
      )}
      <Link to={to} className="text-accent-ink hover:underline">
        {t.grants.vouchedLink}
      </Link>
    </div>
  );
}
