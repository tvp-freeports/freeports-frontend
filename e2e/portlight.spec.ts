import { expect, expectNoHorizontalScroll, site, test } from "./fixtures";

test.describe("frame", () => {
  test("home offers the profiles and the footer names what produced the data", async ({ page }) => {
    await page.goto(site("/"));
    await expect(page.getByRole("heading", { level: 1 })).toContainText("How much of this money");
    for (const name of ["Investor", "Saver", "Compare"]) {
      await expect(page.getByRole("link", { name: new RegExp(name) }).first()).toBeVisible();
    }
    const footer = page.getByRole("contentinfo");
    await expect(footer).toContainText("v0.9.0-demo");
    await expect(footer).toContainText("OHCHR25, DBIO25, UNSR25");
    await expect(footer.getByRole("link", { name: /warning/ })).toBeVisible();
    await expectNoHorizontalScroll(page);
  });

  test("internal links keep the backend and the list selection", async ({ page }) => {
    await page.goto(site("/?lists=DBIO25"));
    await page.getByRole("navigation", { name: "Profile" }).getByRole("link", { name: "Saver" }).click();
    await expect(page).toHaveURL(/\/saver\?/);
    const url = new URL(page.url());
    expect(url.searchParams.get("lists")).toBe("DBIO25");
    expect(url.searchParams.get("api")).not.toBeNull();
  });

  test("an unreachable node says so and offers another", async ({ page }) => {
    await page.goto("/?api=http%3A%2F%2F127.0.0.1%3A9");
    await expect(page.getByRole("heading", { name: "The data node cannot be reached" })).toBeVisible();
    await expect(page.getByRole("textbox", { name: "Other URL…" })).toBeVisible();
  });
});

test.describe("investor", () => {
  test("search finds a fund and its page shows the share, the holdings and their pages", async ({ page }) => {
    await page.goto(site("/investor"));
    await page.getByRole("combobox", { name: "Find a fund" }).fill("tirreno pension");
    await page.getByRole("option", { name: /Tirreno Pension Fund/ }).click();
    await expect(page.getByRole("heading", { level: 1 })).toHaveText("Tirreno Pension Fund");
    await expect(page.getByText("Share of net assets").first()).toBeVisible();
    const holdings = page.locator("section", { hasText: "Holdings in listed companies" });
    await expect(holdings.getByRole("row")).toHaveCount(7); // header + 6
    await expect(holdings.getByText("1 holding has no adjusted value")).toBeVisible();

    await holdings.getByRole("link", { name: /TIRRENO-AR25, p\. \d+/ }).first().click();
    await expect(page).toHaveURL(/\/method\?.*report=TIRRENO-AR25/);
    await expect(page.locator("#report-TIRRENO-AR25")).toHaveClass(/bg-accent/);
  });

  test("the ranking lists every fund and filters by banking group", async ({ page }) => {
    await page.goto(site("/investor"));
    const ranking = page.locator("section", { hasText: "Funds ranked by share" });
    await expect(ranking.getByText(/\d+ rows/)).toBeVisible();
    const before = await ranking.getByText(/^\d+ rows$/).textContent();
    await ranking.getByLabel("Banking group").selectOption("Lumen Bank");
    await expect(ranking.getByText(/^\d+ rows$/)).not.toHaveText(before ?? "");
    await expect(ranking.locator("tbody tr").first()).toContainText("Lumen");
  });

  test("selecting fewer lists changes the figures and lives in the URL", async ({ page }) => {
    await page.goto(site("/investor/funds/12"));
    const share = page.getByText("Share of net assets", { exact: true }).first().locator("..");
    const all = await share.textContent();
    await page.locator("summary[aria-label='Lists']").click();
    await page.getByRole("checkbox", { name: /OHCHR25/ }).uncheck();
    await expect(page).toHaveURL(/lists=DBIO25%2CUNSR25|lists=DBIO25,UNSR25/);
    await expect(share).not.toHaveText(all ?? "");
  });
});

test.describe("saver", () => {
  test("every banking group is ranked, and a group shows its funds and companies", async ({ page }) => {
    await page.goto(site("/saver"));
    await expect(page.locator("section", { hasText: "All banking groups" }).getByText("8 rows")).toBeVisible();
    await page.getByRole("navigation", { name: "Banking groups" }).getByRole("button", { name: "Cassa Ponente" }).click();
    await expect(page.getByRole("heading", { level: 1 })).toHaveText("Cassa Ponente");
    await expect(page.locator("section", { hasText: "Funds of the group" }).getByText("11 rows")).toBeVisible();
    await expect(page.getByRole("img", { name: "Inside the group" })).toBeVisible();
    // the prototype's "investments of a bank" table: every holding, with its fund
    const holdings = page.locator("section", { hasText: "Every holding of the group's funds" });
    await expect(holdings.getByRole("columnheader", { name: "Fund", exact: true })).toBeVisible();
    await expect(holdings.getByText("73 rows")).toBeVisible();
  });

  test("a node without banking groups explains what is missing", async ({ page }) => {
    await page.route("**/banking-groups*", (route) =>
      route.fulfill({
        status: 503,
        contentType: "application/json",
        body: JSON.stringify({ error: "`banking_groups_to_funds.csv` is not in the additional source" }),
      }),
    );
    await page.goto(site("/saver"));
    await expect(page.getByText("Not available on this data node")).toBeVisible();
    await expect(page.getByText("banking_groups_to_funds.csv")).toBeVisible();
  });
});

test.describe("compare", () => {
  test("two funds side by side, per list and shared companies", async ({ page }) => {
    await page.goto(site("/compare"));
    await expect(page.getByText("Pick at least two to compare.")).toBeVisible();
    for (const query of ["tirreno pension", "lumen balanced"]) {
      await page.getByRole("combobox", { name: "Add a fund" }).fill(query);
      await page.getByRole("option").first().click();
    }
    const table = page.locator("section", { hasText: "Side by side" }).getByRole("table");
    await expect(table.getByRole("columnheader")).toHaveCount(3);
    await expect(page.getByRole("img", { name: "Per list" })).toBeVisible();
    await expect(page.getByRole("img", { name: "Shared companies" })).toBeVisible();
    expect(new URL(page.url()).searchParams.getAll("item")).toHaveLength(2);
  });
});

test.describe("data & method", () => {
  test("shows the traceability, the files and the warnings", async ({ page }) => {
    await page.goto(site("/method"));
    await expect(page.getByRole("link", { name: "Demo formats (fake data)" })).toBeVisible();
    await expect(page.getByText("yes — same version and fingerprints as recorded")).toBeVisible();
    await expect(page.getByText("adjusted_fund_assets.csv")).toBeVisible();
    await expect(page.locator("section", { hasText: "Warnings on this data" }).getByText("Cassa Ponente")).toBeVisible();
    await expectNoHorizontalScroll(page);
  });
});
