// Find a fund by name, management company or banking group (docs/profiles-and-views.md §
// Investor), as a combobox: arrows move, Enter opens.

import { useId, useMemo, useState } from "react";
import { useNavigate, useSearchParams } from "react-router";
import type { FundView } from "~/api/types";
import { formatPct } from "~/format";
import { t } from "~/i18n";
import { searchFunds } from "~/select";
import { linkTo } from "~/state";

export default function FundSearch({
  funds,
  autoFocus = false,
  onPick,
  label = t.investor.searchLabel,
}: {
  funds: FundView[];
  autoFocus?: boolean;
  /** Instead of opening the fund's page. */
  onPick?: (fund: FundView) => void;
  label?: string;
}) {
  const [query, setQuery] = useState("");
  const [active, setActive] = useState(0);
  const navigate = useNavigate();
  const [search] = useSearchParams();
  const id = useId();
  const results = useMemo(() => searchFunds(funds, query), [funds, query]);
  const open = query.trim().length > 0;

  function go(fund: FundView) {
    if (onPick) {
      onPick(fund);
      setQuery("");
    } else navigate(linkTo(`/investor/funds/${fund.fund_id}`, search));
  }

  return (
    <div className="relative">
      <label htmlFor={id} className="mb-1 block text-sm font-medium text-ink">
        {label}
      </label>
      <input
        id={id}
        type="search"
        role="combobox"
        aria-expanded={open}
        aria-controls={`${id}-list`}
        aria-activedescendant={open && results[active] ? `${id}-${results[active].fund_id}` : undefined}
        autoComplete="off"
        autoFocus={autoFocus}
        value={query}
        placeholder={t.investor.searchPlaceholder}
        onChange={(event) => {
          setQuery(event.target.value);
          setActive(0);
        }}
        onKeyDown={(event) => {
          if (event.key === "ArrowDown") setActive((i) => Math.min(i + 1, results.length - 1));
          else if (event.key === "ArrowUp") setActive((i) => Math.max(i - 1, 0));
          else if (event.key === "Enter" && results[active]) go(results[active]);
          else return;
          event.preventDefault();
        }}
        className="w-full rounded-lg border border-line bg-surface px-3 py-2.5 text-ink placeholder:text-muted focus:border-accent focus:outline-none"
      />
      {open && (
        <ul
          id={`${id}-list`}
          role="listbox"
          className="absolute z-20 mt-1 max-h-96 w-full overflow-auto rounded-lg border border-line bg-surface py-1 shadow-lg"
        >
          {results.length === 0 && <li className="px-3 py-2 text-sm text-muted">{t.investor.searchNone}</li>}
          {results.map((fund, index) => (
            <li
              key={fund.fund_id}
              id={`${id}-${fund.fund_id}`}
              role="option"
              aria-selected={index === active}
              onMouseDown={(event) => {
                event.preventDefault();
                go(fund);
              }}
              onMouseEnter={() => setActive(index)}
              className={`flex cursor-pointer items-baseline justify-between gap-3 px-3 py-2 text-sm ${index === active ? "bg-accent/10" : ""}`}
            >
              <span className="min-w-0">
                <span className="block truncate text-ink">{fund.name}</span>
                <span className="block truncate text-xs text-muted">
                  {[fund.management_company, fund.banking_groups.join(", ")].filter(Boolean).join(" · ")}
                </span>
              </span>
              <span className="tabular shrink-0 text-ink-2">{formatPct(fund.exposure_pct)}</span>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
