// The browser side of the configuration: reads `config.json` once, the visitor's choice from
// localStorage, and resolves the backend for a page URL.

import { parseSiteConfig, resolveBackend, STORAGE_KEY, normalizeUrl } from "./resolve";
import type { ResolvedBackend, SiteConfig } from "./resolve";

export interface LoadedConfig {
  config: SiteConfig | null;
  /** Why `config.json` could not be used, in words; `null` when it was read. */
  problem: string | null;
}

let configPromise: Promise<LoadedConfig> | null = null;

/** `config.json` next to `index.html`, fetched once per page load. */
export function loadSiteConfig(fetchImpl: typeof fetch = fetch): Promise<LoadedConfig> {
  configPromise ??= (async () => {
    const url = `${import.meta.env.BASE_URL}config.json`;
    try {
      const response = await fetchImpl(url, { cache: "no-cache" });
      if (!response.ok) return { config: null, problem: `config.json: HTTP ${response.status}` };
      return { config: parseSiteConfig(await response.json()), problem: null };
    } catch (error) {
      return { config: null, problem: `config.json is unreadable: ${(error as Error).message}` };
    }
  })();
  return configPromise;
}

/** For tests: forget the fetched `config.json`. */
export function resetSiteConfig(): void {
  configPromise = null;
}

// Storage can be absent or throw (private windows, blocked site data): the choice is then simply
// not remembered.
export function readStoredBackend(): string | null {
  try {
    return window.localStorage.getItem(STORAGE_KEY);
  } catch {
    return null;
  }
}

export function storeBackend(url: string | null): void {
  try {
    const clean = normalizeUrl(url);
    if (clean === null) window.localStorage.removeItem(STORAGE_KEY);
    else window.localStorage.setItem(STORAGE_KEY, clean);
  } catch {
    // not remembered; the current page still uses it through ?api=
  }
}

export interface Backend extends LoadedConfig {
  resolved: ResolvedBackend;
}

export async function backendFor(pageUrl: URL): Promise<Backend> {
  const loaded = await loadSiteConfig();
  const resolved = resolveBackend({
    query: pageUrl.searchParams.get("api"),
    stored: readStoredBackend(),
    config: loaded.config,
  });
  return { ...loaded, resolved };
}
