// The one place that talks to a backend node. One function per view of docs/api.md; every
// failure becomes an `ApiError` carrying the status and the backend's message in words.

import type {
  CompanyDetail,
  CompanyView,
  Envelope,
  FundDetail,
  FundView,
  GroupDetail,
  GrantsSummary,
  GrantsView,
  GroupView,
  Health,
  HoldingView,
  ListView,
  ReportView,
  RunRecord,
  Traceability,
} from "./types";

/** `0` when the node could not be reached at all. */
export type ApiStatus = 0 | 400 | 404 | 503 | number;

export class ApiError extends Error {
  constructor(
    readonly status: ApiStatus,
    message: string,
    readonly url: string,
  ) {
    super(message);
    this.name = "ApiError";
  }

  /** The view needs an additional file the node does not have: explain, don't fail. */
  get unavailable(): boolean {
    return this.status === 503;
  }
}

export interface Client {
  readonly baseUrl: string;
  health(): Promise<Health>;
  traceability(): Promise<Traceability>;
  /** `run.json` exactly as the run wrote it, or `null` when the run is not recorded. */
  runRecord(): Promise<RunRecord | null>;
  /** One summary per part whose grants the node serves. */
  grants(): Promise<{ data: GrantsSummary[] }>;
  /** A part's grants whole, or `null` when the node serves none of that part. */
  grantsOf(part: string): Promise<GrantsView | null>;
  lists(lists?: string[] | null): Promise<Envelope<ListView[]>>;
  reports(lists?: string[] | null): Promise<Envelope<ReportView[]>>;
  funds(lists?: string[] | null): Promise<Envelope<FundView[]>>;
  fund(id: number, lists?: string[] | null): Promise<Envelope<FundDetail>>;
  holdings(id: number, lists?: string[] | null): Promise<Envelope<HoldingView[]>>;
  bankingGroups(lists?: string[] | null): Promise<Envelope<GroupView[]>>;
  bankingGroup(name: string, lists?: string[] | null): Promise<Envelope<GroupDetail>>;
  fundGroups(lists?: string[] | null): Promise<Envelope<GroupView[]>>;
  fundGroup(name: string, lists?: string[] | null): Promise<Envelope<GroupDetail>>;
  companies(lists?: string[] | null): Promise<Envelope<CompanyView[]>>;
  company(name: string, lists?: string[] | null): Promise<Envelope<CompanyDetail>>;
}

export function viewUrl(baseUrl: string, path: string, lists?: string[] | null): string {
  const query = lists && lists.length ? `?lists=${lists.map(encodeURIComponent).join(",")}` : "";
  return `${baseUrl}${path}${query}`;
}

async function errorMessage(response: Response): Promise<string> {
  try {
    const body: unknown = await response.json();
    if (body && typeof body === "object" && typeof (body as { error?: unknown }).error === "string") {
      return (body as { error: string }).error;
    }
  } catch {
    // not the backend's JSON error body
  }
  return `HTTP ${response.status} ${response.statusText}`.trim();
}

export function createClient(
  baseUrl: string,
  { fetchImpl = fetch, signal }: { fetchImpl?: typeof fetch; signal?: AbortSignal } = {},
): Client {
  async function get<T>(path: string, lists?: string[] | null): Promise<T> {
    const url = viewUrl(baseUrl, path, lists);
    let response: Response;
    try {
      response = await fetchImpl(url, { signal, headers: { Accept: "application/json" } });
    } catch (error) {
      if ((error as Error).name === "AbortError") throw error;
      throw new ApiError(0, `the backend at ${baseUrl} cannot be reached (${(error as Error).message})`, url);
    }
    if (!response.ok) throw new ApiError(response.status, await errorMessage(response), url);
    return (await response.json()) as T;
  }
  const seg = encodeURIComponent;

  return {
    baseUrl,
    health: () => get("/health"),
    traceability: () => get("/traceability"),
    runRecord: async () => {
      try {
        return await get<RunRecord>("/data/output/run");
      } catch (error) {
        if (error instanceof ApiError && error.status === 404) return null;
        throw error;
      }
    },
    grants: () => get("/grants"),
    grantsOf: async (part) => {
      try {
        return await get<GrantsView>(`/grants/${seg(part)}`);
      } catch (error) {
        if (error instanceof ApiError && error.status === 404) return null;
        throw error;
      }
    },
    lists: (lists) => get("/lists", lists),
    reports: (lists) => get("/reports", lists),
    funds: (lists) => get("/funds", lists),
    fund: (id, lists) => get(`/funds/${id}`, lists),
    holdings: (id, lists) => get(`/funds/${id}/holdings`, lists),
    bankingGroups: (lists) => get("/banking-groups", lists),
    bankingGroup: (name, lists) => get(`/banking-groups/${seg(name)}`, lists),
    fundGroups: (lists) => get("/fund-groups", lists),
    fundGroup: (name, lists) => get(`/fund-groups/${seg(name)}`, lists),
    companies: (lists) => get("/companies", lists),
    company: (name, lists) => get(`/companies/${seg(name)}`, lists),
  };
}

/** A view that may be unavailable on this node (503): the answer, or why it is missing. */
export type Maybe<T> = { ok: true; value: T } | { ok: false; reason: string };

export async function optional<T>(promise: Promise<T>): Promise<Maybe<T>> {
  try {
    return { ok: true, value: await promise };
  } catch (error) {
    if (error instanceof ApiError && error.unavailable) return { ok: false, reason: error.message };
    throw error;
  }
}
