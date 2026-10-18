// The global list selection (the backend's `lists` parameter), kept in the URL so that a view
// can be shared as a link. No parameter means every target list.

import { useEffect, useState } from "react";
import { useSearchParams } from "react-router";
import type { ListView } from "~/api/types";
import { useListColors } from "~/routes/shell";
import { t } from "~/i18n";
import { parseLists, serializeLists } from "~/state";
import Popover from "./Popover";

export default function ListSelector({ lists, targets }: { lists: ListView[]; targets: string[] }) {
  const [search, setSearch] = useSearchParams();
  const colorOf = useListColors();
  // The navigation runs in a transition: without a synchronous copy of the clicked selection, the
  // checkbox would snap back until the new figures arrive.
  const [pending, setPending] = useState<string[] | null>(null);
  useEffect(() => setPending(null), [search]);
  const selected = pending ?? parseLists(search) ?? targets;
  const active = targets.filter((name) => selected.includes(name));
  const byName = new Map(lists.map((list) => [list.name, list]));

  function update(next: string[]) {
    setPending(next);
    setSearch((current) => {
      const params = new URLSearchParams(current);
      const value = serializeLists(next, targets);
      if (value === null) params.delete("lists");
      else params.set("lists", value);
      return params;
    });
  }

  function toggle(name: string) {
    const next = active.includes(name) ? active.filter((n) => n !== name) : [...active, name];
    if (next.length) update(next); // at least one list stays selected
  }

  const summary =
    active.length === targets.length ? t.lists.all : active.length === 1 ? active[0] : t.lists.some(active.length, targets.length);

  return (
    <Popover label={t.lists.label} summary={<span className="max-w-[12rem] truncate">{summary}</span>}>
      <fieldset>
        <legend className="mb-2 text-xs text-muted">{t.lists.help}</legend>
        <ul className="space-y-1">
          {targets.map((name) => {
            const list = byName.get(name);
            return (
              <li key={name}>
                <label className="flex cursor-pointer items-start gap-2 rounded-md px-1.5 py-1 hover:bg-plane">
                  <input
                    type="checkbox"
                    checked={active.includes(name)}
                    onChange={() => toggle(name)}
                    className="mt-1 accent-[var(--accent)]"
                  />
                  <span aria-hidden className="mt-1.5 size-2 shrink-0 rounded-full" style={{ background: colorOf(name) }} />
                  <span className="min-w-0 text-sm">
                    <span className="font-medium text-ink">{name}</span>
                    {list && (
                      <span className="block text-xs text-muted">
                        {[list.institution, list.date, t.lists.companies(list.companies)].filter(Boolean).join(" · ")}
                      </span>
                    )}
                  </span>
                </label>
              </li>
            );
          })}
        </ul>
        {active.length !== targets.length && (
          <button type="button" onClick={() => update(targets)} className="mt-2 text-xs text-accent-ink underline">
            {t.lists.reset}
          </button>
        )}
      </fieldset>
    </Popover>
  );
}
