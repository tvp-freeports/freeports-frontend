// The permanent summary of what produced the data, on every page (docs/profiles-and-views.md §
// Data & method).

import { Link, useSearchParams } from "react-router";
import type { Traceability } from "~/api/types";
import { t } from "~/i18n";
import { linkTo } from "~/state";

export default function TraceFooter({ trace }: { trace: Traceability }) {
  const [search] = useSearchParams();
  const items: [string, string][] = [];
  if (trace.formats_repo?.version || trace.formats_repo?.description) {
    items.push([t.footer.formats, [trace.formats_repo.description, trace.formats_repo.version].filter(Boolean).join(" ")]);
  }
  if (trace.input_db.version) items.push([t.footer.inputDb, trace.input_db.version]);
  if (trace.market_values) items.push([t.footer.marketValues, `${trace.market_values.currency}, ${trace.market_values.date}`]);
  items.push([t.footer.lists, trace.target_lists.map((list) => list.name).join(", ")]);

  return (
    <footer className="border-t border-line bg-surface">
      <div className="mx-auto flex max-w-7xl flex-wrap items-center gap-x-5 gap-y-1 px-4 py-3 text-xs text-ink-2">
        <span className="font-medium text-ink">{t.footer.data}</span>
        {!trace.recorded && <span className="text-warn">{t.footer.notRecorded}</span>}
        {items.map(([label, value]) => (
          <span key={label}>
            <span className="text-muted">{label}</span> {value}
          </span>
        ))}
        {trace.warnings.length > 0 && (
          <Link to={linkTo("/method", search) + "#warnings"} className="text-warn underline">
            ▲ {t.footer.warnings(trace.warnings.length)}
          </Link>
        )}
        <Link to={linkTo("/method", search)} className="ml-auto text-accent-ink underline">
          {t.footer.details}
        </Link>
      </div>
    </footer>
  );
}
