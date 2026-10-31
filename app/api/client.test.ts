import { ApiError, createClient, optional, viewUrl } from "./client";

function answer(status: number, body: unknown, statusText = ""): Response {
  return new Response(typeof body === "string" ? body : JSON.stringify(body), {
    status,
    statusText,
    headers: { "Content-Type": "application/json" },
  });
}

describe("viewUrl", () => {
  it("adds no parameter for the default selection", () => {
    expect(viewUrl("http://x", "/funds", null)).toBe("http://x/funds");
    expect(viewUrl("http://x", "/funds", [])).toBe("http://x/funds");
  });

  it("joins the lists with commas, each encoded", () => {
    expect(viewUrl("http://x", "/funds", ["A B", "C,D"])).toBe("http://x/funds?lists=A%20B,C%2CD");
  });
});

describe("createClient", () => {
  it("builds every view path, percent-encoding names", async () => {
    const seen: string[] = [];
    const fetchImpl = (async (url: string) => {
      seen.push(url);
      return answer(200, {});
    }) as unknown as typeof fetch;
    const api = createClient("http://n", { fetchImpl });
    await api.health();
    await api.traceability();
    await api.runRecord();
    await api.lists();
    await api.reports(["L1"]);
    await api.funds();
    await api.fund(4, ["L1", "L2"]);
    await api.holdings(4);
    await api.bankingGroups();
    await api.bankingGroup("Bank X/Y");
    await api.fundGroups();
    await api.fundGroup("G-EQUITY");
    await api.companies();
    await api.company("BETA CORP, CLASS A");
    await api.grants();
    await api.grantsOf("formats_repo");
    expect(seen).toEqual([
      "http://n/health",
      "http://n/traceability",
      "http://n/data/output/run",
      "http://n/lists",
      "http://n/reports?lists=L1",
      "http://n/funds",
      "http://n/funds/4?lists=L1,L2",
      "http://n/funds/4/holdings",
      "http://n/banking-groups",
      "http://n/banking-groups/Bank%20X%2FY",
      "http://n/fund-groups",
      "http://n/fund-groups/G-EQUITY",
      "http://n/companies",
      "http://n/companies/BETA%20CORP%2C%20CLASS%20A",
      "http://n/grants",
      "http://n/grants/formats_repo",
    ]);
  });

  it("reads a missing run record as not recorded, and fails on any other error", async () => {
    const missing = createClient("http://n", { fetchImpl: (async () => answer(404, { error: "no run.json" })) as unknown as typeof fetch });
    expect(await missing.runRecord()).toBeNull();
    const broken = createClient("http://n", { fetchImpl: (async () => answer(500, { error: "boom" })) as unknown as typeof fetch });
    await expect(broken.runRecord()).rejects.toMatchObject({ status: 500, message: "boom" });
  });

  it("reads a part with no grants as none, and fails on any other error", async () => {
    const missing = createClient("http://n", { fetchImpl: (async () => answer(404, { error: "no grants" })) as unknown as typeof fetch });
    expect(await missing.grantsOf("engine")).toBeNull();
    const broken = createClient("http://n", { fetchImpl: (async () => answer(500, { error: "boom" })) as unknown as typeof fetch });
    await expect(broken.grantsOf("engine")).rejects.toMatchObject({ status: 500 });
  });

  it("returns the parsed body", async () => {
    const fetchImpl = (async () => answer(200, { status: "ok", version: "1" })) as unknown as typeof fetch;
    await expect(createClient("http://n", { fetchImpl }).health()).resolves.toEqual({ status: "ok", version: "1" });
  });

  describe("errors", () => {
    it.each([400, 404, 503])("carries status %i and the backend's message", async (status) => {
      const fetchImpl = (async () => answer(status, { error: "the reason in words" })) as unknown as typeof fetch;
      const error = await createClient("http://n", { fetchImpl }).funds().catch((e: unknown) => e);
      expect(error).toBeInstanceOf(ApiError);
      expect(error).toMatchObject({ status, message: "the reason in words", url: "http://n/funds" });
      expect((error as ApiError).unavailable).toBe(status === 503);
    });

    it("falls back to the status line when the body is not the backend's", async () => {
      const fetchImpl = (async () => answer(502, "<html>", "Bad Gateway")) as unknown as typeof fetch;
      await expect(createClient("http://n", { fetchImpl }).funds()).rejects.toMatchObject({
        status: 502,
        message: "HTTP 502 Bad Gateway",
      });
    });

    it("reports an unreachable node with status 0, naming it", async () => {
      const fetchImpl = (async () => {
        throw new TypeError("Failed to fetch");
      }) as unknown as typeof fetch;
      await expect(createClient("http://n", { fetchImpl }).funds()).rejects.toMatchObject({
        status: 0,
        message: "the backend at http://n cannot be reached (Failed to fetch)",
      });
    });

    it("lets an abort through unchanged", async () => {
      const abort = new DOMException("aborted", "AbortError");
      const fetchImpl = (async () => {
        throw abort;
      }) as unknown as typeof fetch;
      await expect(createClient("http://n", { fetchImpl }).funds()).rejects.toBe(abort);
    });
  });
});

describe("optional", () => {
  it("wraps an answer", async () => {
    await expect(optional(Promise.resolve(3))).resolves.toEqual({ ok: true, value: 3 });
  });

  it("turns a 503 into its reason", async () => {
    const error = new ApiError(503, "`banking_groups_to_funds.csv` is not in the additional source", "u");
    await expect(optional(Promise.reject(error))).resolves.toEqual({ ok: false, reason: error.message });
  });

  it("lets any other failure through", async () => {
    const error = new ApiError(404, "no", "u");
    await expect(optional(Promise.reject(error))).rejects.toBe(error);
  });
});
