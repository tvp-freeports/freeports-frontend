// Where the backend URL comes from (docs/configuration.md): the first source that gives a value
// wins — `?api=` in the page URL, the backend picked in the UI, `api_url` of `config.json`, the
// development default.

export const DEFAULT_API_URL = "http://localhost:3000";
export const STORAGE_KEY = "portlight.api_url";

export interface BackendNode {
  name: string;
  url: string;
}

export interface SiteConfig {
  api_url?: string;
  nodes: BackendNode[];
}

export type BackendSource = "query" | "stored" | "config" | "default";

export interface ResolvedBackend {
  url: string;
  source: BackendSource;
}

export interface BackendInputs {
  query: string | null;
  stored: string | null;
  config: SiteConfig | null;
}

/** Strips trailing slashes, so that `${url}/funds` never has two. Empty text is no value. */
export function normalizeUrl(url: string | null | undefined): string | null {
  const trimmed = url?.trim() ?? "";
  if (trimmed === "") return null;
  return trimmed.replace(/\/+$/, "");
}

export function resolveBackend({ query, stored, config }: BackendInputs): ResolvedBackend {
  const candidates: [string | null, BackendSource][] = [
    [normalizeUrl(query), "query"],
    [normalizeUrl(stored), "stored"],
    [normalizeUrl(config?.api_url), "config"],
  ];
  for (const [url, source] of candidates) {
    if (url !== null) return { url, source };
  }
  return { url: DEFAULT_API_URL, source: "default" };
}

/**
 * Reads `config.json` as written by a host: unknown fields are ignored, a malformed `nodes`
 * entry is dropped. Throws on anything that is not an object, so the caller can say the file is
 * unreadable.
 */
export function parseSiteConfig(raw: unknown): SiteConfig {
  if (typeof raw !== "object" || raw === null || Array.isArray(raw)) {
    throw new Error("config.json is not a JSON object");
  }
  const record = raw as Record<string, unknown>;
  const apiUrl = typeof record.api_url === "string" ? normalizeUrl(record.api_url) : null;
  const nodes = Array.isArray(record.nodes)
    ? record.nodes.flatMap((node): BackendNode[] => {
        if (typeof node !== "object" || node === null) return [];
        const { name, url } = node as Record<string, unknown>;
        const clean = typeof url === "string" ? normalizeUrl(url) : null;
        if (clean === null) return [];
        return [{ name: typeof name === "string" && name.trim() ? name.trim() : clean, url: clean }];
      })
    : [];
  return apiUrl === null ? { nodes } : { api_url: apiUrl, nodes };
}
