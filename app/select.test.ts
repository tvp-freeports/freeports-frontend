import { byCompany, distinct, filterFunds, mapLimited, searchFunds, sharedCompanies } from "./select";
import { fund, holding } from "./testing/factories";

const funds = [
  fund({ fund_id: 1, name: "CHALLENGE EUROPEAN EQUITY FUND", management_company: "Mediolanum International", banking_groups: ["Banca_Mediolanum"], sfdr: "Art. 8" }),
  fund({ fund_id: 2, name: "EUROPEAN BOND", management_company: "Other SGR", banking_groups: ["Mediobanca", "Banca_Mediolanum"], sfdr: null }),
  fund({ fund_id: 3, name: "Fondo Équilibre", management_company: "Other SGR", banking_groups: [], sfdr: "Art. 9" }),
];

describe("searchFunds", () => {
  it("finds nothing for an empty query", () => {
    expect(searchFunds(funds, "  ")).toEqual([]);
  });

  it("puts a name starting with the query first", () => {
    expect(searchFunds(funds, "european").map((f) => f.fund_id)).toEqual([2, 1]);
  });

  it("matches the management company and the banking groups", () => {
    expect(searchFunds(funds, "mediobanca").map((f) => f.fund_id)).toEqual([2]);
    expect(searchFunds(funds, "other sgr").map((f) => f.fund_id)).toEqual([2, 3]);
  });

  it("needs every word, and ignores case and accents", () => {
    expect(searchFunds(funds, "equilibre fondo").map((f) => f.fund_id)).toEqual([3]);
    expect(searchFunds(funds, "european mediobanca").map((f) => f.fund_id)).toEqual([2]);
  });

  it("ranks a name match above a match elsewhere", () => {
    expect(searchFunds(funds, "mediolanum").map((f) => f.fund_id)).toEqual([1, 2]);
  });

  it("stops at the limit", () => {
    expect(searchFunds(funds, "e", 1)).toHaveLength(1);
  });
});

describe("filterFunds", () => {
  it("keeps everything without a filter", () => {
    expect(filterFunds(funds, {})).toHaveLength(3);
  });

  it("combines the filters", () => {
    expect(filterFunds(funds, { bankingGroup: "Banca_Mediolanum", managementCompany: "Other SGR" }).map((f) => f.fund_id)).toEqual([2]);
    expect(filterFunds(funds, { sfdr: "Art. 9" }).map((f) => f.fund_id)).toEqual([3]);
  });
});

describe("distinct", () => {
  it("drops empty values and sorts", () => {
    expect(distinct(["b", null, "a", "", "b", undefined])).toEqual(["a", "b"]);
  });
});

describe("byCompany", () => {
  it("adds up the adjusted amounts per company and counts the uncovered holdings", () => {
    expect(
      byCompany([
        holding({ investment_id: 1, investee: "Alpha", market_value_eur: 2760 }),
        holding({ investment_id: 2, investee: "Beta", market_value_eur: 5520 }),
        holding({ investment_id: 3, investee: "Alpha", market_value_eur: null }),
        holding({ investment_id: 4, investee: "Gamma", market_value_eur: 1380 }),
      ]),
    ).toEqual([
      { name: "Beta", amount: 5520, holdings: 1, uncovered: 0 },
      { name: "Alpha", amount: 2760, holdings: 2, uncovered: 1 },
      { name: "Gamma", amount: 1380, holdings: 1, uncovered: 0 },
    ]);
  });

  it("names a holding without investee", () => {
    expect(byCompany([holding({ investee: null })])[0].name).toBe("—");
  });
});

describe("mapLimited", () => {
  it("keeps the order and never runs more than the limit at once", async () => {
    let running = 0;
    let peak = 0;
    const result = await mapLimited([30, 10, 20, 5, 15], 2, async (ms) => {
      running += 1;
      peak = Math.max(peak, running);
      await new Promise((resolve) => setTimeout(resolve, ms));
      running -= 1;
      return ms * 2;
    });
    expect(result).toEqual([60, 20, 40, 10, 30]);
    expect(peak).toBe(2);
  });

  it("handles an empty input", async () => {
    await expect(mapLimited([], 3, async (x) => x)).resolves.toEqual([]);
  });
});

describe("sharedCompanies", () => {
  it("puts the most shared companies first, then the largest", () => {
    const a = new Map<string, number | null>([["Alpha", 10], ["Beta", 5], ["Gamma", 100]]);
    const b = new Map<string, number | null>([["Beta", 1], ["Alpha", 1], ["Delta", 2]]);
    const { rows, total } = sharedCompanies([a, b]);
    expect(total).toBe(4);
    expect(rows.map((r) => r.company)).toEqual(["Alpha", "Beta", "Gamma", "Delta"]);
    expect(rows[0]).toEqual({ company: "Alpha", holders: 2, amounts: [10, 1] });
    expect(rows[2]).toEqual({ company: "Gamma", holders: 1, amounts: [100, null] });
  });

  it("counts a held company without amount as held", () => {
    const { rows } = sharedCompanies([new Map([["Alpha", null]])]);
    expect(rows[0]).toEqual({ company: "Alpha", holders: 1, amounts: [0] });
  });

  it("stops at the limit but reports the total", () => {
    const item = new Map<string, number | null>([["A", 1], ["B", 2], ["C", 3]]);
    expect(sharedCompanies([item], 2)).toMatchObject({ total: 3, rows: [{ company: "C" }, { company: "B" }] });
  });
});
