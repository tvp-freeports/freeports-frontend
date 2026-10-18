// State that lives in the page URL, so that a view can be shared as a link: the backend (`api`)
// and the list selection (`lists`, the backend's own parameter, comma-separated).

/** Search parameters every internal link carries over. */
export const SHARED_PARAMS = ["api", "lists"] as const;

/** The selected lists, or `null` for the backend's default (every target list). */
export function parseLists(search: URLSearchParams): string[] | null {
  const raw = search.get("lists");
  if (raw === null) return null;
  const names = [...new Set(raw.split(",").map((name) => name.trim()).filter(Boolean))];
  return names.length ? names : null;
}

/**
 * The `lists` value for a selection: `null` (no parameter) when the selection is every target
 * list, so that the default stays the backend's.
 */
export function serializeLists(selected: string[], targets: string[]): string | null {
  const chosen = targets.filter((name) => selected.includes(name));
  if (chosen.length === 0 || chosen.length === targets.length) return null;
  return chosen.join(",");
}

/** `path` with the shared parameters of `current` carried over, plus `extra` (`null` removes). */
export function linkTo(
  path: string,
  current: URLSearchParams,
  extra: Record<string, string | null> = {},
): string {
  const next = new URLSearchParams();
  for (const key of SHARED_PARAMS) {
    const value = current.get(key);
    if (value !== null) next.set(key, value);
  }
  for (const [key, value] of Object.entries(extra)) {
    if (value === null) next.delete(key);
    else next.set(key, value);
  }
  const query = next.toString();
  return query ? `${path}?${query}` : path;
}
