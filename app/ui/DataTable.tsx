// One table component for every listing: sortable columns, a text filter over the columns that
// declare `search`, CSV export of the filtered rows with exact values.

import { useMemo, useState } from "react";
import type { ReactNode } from "react";
import { downloadCsv, toCsv } from "~/csv";
import type { CsvCell } from "~/csv";
import { t } from "~/i18n";
import { buttonClass } from "./primitives";

export interface Column<T> {
  key: string;
  label: string;
  /** The value sorted on and exported. */
  value: (row: T) => string | number | null;
  render?: (row: T) => ReactNode;
  numeric?: boolean;
  /** Included in the text filter. */
  search?: boolean;
  /** Exported as several values, e.g. a list of names. Default: `value`. */
  csv?: (row: T) => CsvCell;
}

export interface DataTableProps<T> {
  rows: T[];
  columns: Column<T>[];
  rowKey: (row: T) => string | number;
  initialSort?: { key: string; desc: boolean };
  csvName?: string;
  /** Show at most this many rows until "show all". */
  pageSize?: number;
  highlight?: (row: T) => boolean;
  /** Text the filter starts with (remount with a new `key` to change it). */
  initialFilter?: string;
}

export function compareValues(a: string | number | null, b: string | number | null): number {
  // Unknown last whatever the direction is decided by the caller; here, plain order.
  if (a === null && b === null) return 0;
  if (a === null) return 1;
  if (b === null) return -1;
  if (typeof a === "number" && typeof b === "number") return a - b;
  return String(a).localeCompare(String(b), undefined, { numeric: true, sensitivity: "base" });
}

export function sortRows<T>(rows: T[], value: (row: T) => string | number | null, desc: boolean): T[] {
  return [...rows].sort((x, y) => {
    const a = value(x);
    const b = value(y);
    if (a === null || b === null) return compareValues(a, b); // unknown always last
    return desc ? compareValues(b, a) : compareValues(a, b);
  });
}

export default function DataTable<T>({
  rows,
  columns,
  rowKey,
  initialSort,
  csvName,
  pageSize = 50,
  highlight,
  initialFilter = "",
}: DataTableProps<T>) {
  const [sort, setSort] = useState(initialSort ?? null);
  const [filter, setFilter] = useState(initialFilter);
  const [showAll, setShowAll] = useState(false);
  const searchable = columns.filter((column) => column.search);

  const visible = useMemo(() => {
    const needle = filter.trim().toLowerCase();
    const filtered = needle
      ? rows.filter((row) =>
          searchable.some((column) => String(column.value(row) ?? "").toLowerCase().includes(needle)),
        )
      : rows;
    const column = sort && columns.find((c) => c.key === sort.key);
    return column ? sortRows(filtered, column.value, sort.desc) : filtered;
  }, [rows, filter, sort, columns, searchable]);

  const shown = showAll ? visible : visible.slice(0, pageSize);

  function toggle(column: Column<T>) {
    setSort((current) =>
      current?.key === column.key ? { key: column.key, desc: !current.desc } : { key: column.key, desc: !!column.numeric },
    );
  }

  function exportCsv() {
    const csv = toCsv(
      columns.map((column) => column.label),
      visible.map((row) => columns.map((column) => (column.csv ?? column.value)(row))),
    );
    downloadCsv(`${csvName ?? "table"}.csv`, csv);
  }

  return (
    <div>
      <div className="mb-2 flex flex-wrap items-center gap-2">
        {searchable.length > 0 && (
          <input
            type="search"
            value={filter}
            onChange={(event) => setFilter(event.target.value)}
            placeholder={t.table.filter}
            aria-label={t.table.filter}
            className="min-w-0 flex-1 rounded-md border border-line bg-surface px-2.5 py-1.5 text-sm text-ink placeholder:text-muted sm:max-w-xs"
          />
        )}
        <span className="text-xs text-muted">{t.table.rows(visible.length, rows.length)}</span>
        {csvName && (
          <button type="button" onClick={exportCsv} className={`${buttonClass} ml-auto`}>
            {t.table.export}
          </button>
        )}
      </div>
      <div className="overflow-x-auto rounded-lg border border-line">
        <table className="w-full border-collapse text-sm">
          <thead className="bg-plane text-left text-xs text-muted">
            <tr>
              {columns.map((column) => {
                const active = sort?.key === column.key;
                return (
                  <th
                    key={column.key}
                    scope="col"
                    aria-sort={active ? (sort.desc ? "descending" : "ascending") : undefined}
                    className={`whitespace-nowrap px-3 py-2 font-medium ${column.numeric ? "text-right" : ""}`}
                  >
                    <button type="button" onClick={() => toggle(column)} className="hover:text-ink">
                      {column.label}
                      <span aria-hidden className="ml-1 inline-block w-2">
                        {active ? (sort.desc ? "↓" : "↑") : ""}
                      </span>
                    </button>
                  </th>
                );
              })}
            </tr>
          </thead>
          <tbody>
            {shown.map((row) => (
              <tr
                key={rowKey(row)}
                className={`border-t border-line ${highlight?.(row) ? "bg-accent/10" : "hover:bg-plane"}`}
              >
                {columns.map((column) => (
                  <td
                    key={column.key}
                    className={`px-3 py-1.5 align-top ${column.numeric ? "tabular whitespace-nowrap text-right" : ""}`}
                  >
                    {column.render ? column.render(row) : (column.value(row) ?? "—")}
                  </td>
                ))}
              </tr>
            ))}
          </tbody>
        </table>
        {visible.length === 0 && <p className="p-4 text-center text-sm text-muted">{t.table.none}</p>}
      </div>
      {visible.length > shown.length && (
        <button type="button" onClick={() => setShowAll(true)} className={`${buttonClass} mt-2`}>
          {t.table.showAll(visible.length)}
        </button>
      )}
    </div>
  );
}
