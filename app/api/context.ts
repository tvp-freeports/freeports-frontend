// What every route loader needs: the backend for this page URL, a client bound to it and to the
// navigation's abort signal, and the list selection from the URL.

import { backendFor } from "~/config/runtime";
import { parseLists } from "~/state";
import { createClient } from "./client";

export async function viewContext(request: Request) {
  const url = new URL(request.url);
  const backend = await backendFor(url);
  return {
    url,
    backend,
    api: createClient(backend.resolved.url, { signal: request.signal }),
    lists: parseLists(url.searchParams),
  };
}
