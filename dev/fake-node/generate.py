#!/usr/bin/env python3
"""Writes a fake freeports run for a freeports-backend node: output, input-db, additional.

The data is invented — companies, funds and banks are made-up names, so that no real company is
ever shown on a list of problematic activities — but its shape is a real run's: the exact headers
of the `regular` profile, input-db fingerprints computed with the real recipe, and the gaps a
real run has (holdings without adjusted value, a fund without net assets, funds in another
currency, a fund in two banking groups, a banking group not described).

Standard library only, fixed seed: the same command always writes the same bytes.
    usage: python3 dev/fake-node/generate.py [<directory>]     (default: dev/fake-node/data)
"""

import csv
import hashlib
import json
import random
import sys
from pathlib import Path

SEED = 20261017
USD_TO_EUR = 0.92
MARKET_DATE = "2025-06-30"

LISTS = [
    # name, institution, date, target
    ("OHCHR25", "UN Human Rights Council (demo)", "2025-09-26", True),
    ("DBIO25", "Don't Buy Into Occupation (demo)", "2025-06-01", True),
    ("UNSR25", "UN Special Rapporteur (demo)", "2025-07-03", True),
    ("ARCHIVE23", "Older list (demo)", "2023-06-30", False),
]

COMPANIES = [
    "Aldermoor Construction", "Basalto Infrastrutture", "Cinderhill Security", "Dravon Logistics",
    "Eastwick Telecom", "Fennimore Bank", "Glimmerstone Mining", "Harrowgate Engineering",
    "Ironvale Systems", "Juniper Rail", "Kestrel Surveillance", "Larchmont Energy",
    "Meridia Software", "Northwind Aggregates", "Oakhurst Machinery", "Pellucid Data",
    "Quarrymark Cement", "Ravensby Insurance", "Saltmarsh Utilities", "Thistledown Travel",
    "Umbra Analytics", "Valemont Holdings", "Westerly Shipping", "Xylo Robotics",
    "Yarrowfield Agro", "Zephyr Airlines", "Ambergate Finance", "Brightwater Water",
    "Coldharbour Steel", "Duskwood Defence", "Elmstead Pharma", "Foxglove Retail",
    "Greywater Ports", "Hollowmere Realty", "Inkwell Media", "Jasperline Chemicals",
    "Kingsmere Motors", "Lanternfish Cloud", "Mossbank Paper", "Nettlecombe Foods",
    "Orchardale Hotels", "Pinecrest Payments", "Quillon Optics", "Rookwood Drones",
    "Silverbirch Semiconductors", "Tamarisk Tours", "Underhill Tunnels", "Vantage Cranes",
]

BANKING_GROUPS = [
    # name, country, described in banking_groups.csv
    ("Aurelia Banking Group", "IT", True),
    ("Banca del Lario", "IT", True),
    ("Credito Tirrenico", "IT", True),
    ("Gruppo Borealis", "IT", True),
    ("Helvetia Montis", "CH", True),
    ("Lumen Bank", "FR", True),
    ("Nordhavn Finans", "DK", True),
    ("Cassa Ponente", "IT", False),  # mapped to funds, not described: a warning on purpose
]

MANAGERS = [
    "Aurelia Asset Management", "Lario Gestioni SGR", "Tirreno Investimenti SGR", "Borealis Fund Management",
    "Montis Capital", "Lumen Gestion", "Nordhavn Invest", "Ponente Asset Management",
]
ADVISORS = ["Kite Hill Advisors", "Saltire Partners", "Greenleaf Capital LLP", "Baywater Investors"]

FUND_KINDS = [
    # fund group, name stem, instrument mix (share of bonds), exposure range
    ("EQUITY", "Global Equity", 0.0, (0.04, 0.26)),
    ("EQUITY", "Europe Equity", 0.0, (0.02, 0.18)),
    ("EQUITY", "Technology", 0.0, (0.08, 0.30)),
    ("EQUITY", "Infrastructure", 0.1, (0.06, 0.28)),
    ("BOND", "Euro Corporate Bond", 1.0, (0.01, 0.09)),
    ("BOND", "Global High Yield", 1.0, (0.02, 0.12)),
    ("MIXED", "Balanced", 0.5, (0.02, 0.14)),
    ("MIXED", "Pension", 0.4, (0.01, 0.11)),
    ("MONEY", "Short Term", 1.0, (0.0, 0.02)),
]

HEADERS = {
    "investments.csv": ["ID", "Report", "Report page", "Triggering text", "Investee", "Financial instrument",
                        "Nominal/Quantity", "Market value", "Currency", "% net assets", "Fund ID",
                        "Acquisition cost", "Acquisition currency"],
    "funds.csv": ["ID", "Report", "Report page", "Name", "Managment company ID"],
    "funds_assets.csv": ["ID", "Report", "Report page", "Fund ID", "Date", "Total assets", "Total liabilities",
                         "Total net assets", "Currency"],
    "funds_sfdr_classification.csv": ["Fund ID", "SFDR classification", "Report page", "Report"],
    "funds_esg_indicators.csv": ["Fund ID", "Indicator", "Value", "Report page", "Report"],
    "assets_managers.csv": ["ID", "Report", "Report page", "Name"],
    "investments_managers_to_funds.csv": ["Investment manager ID", "Fund ID"],
    "funds_change_name.csv": ["ID", "Report", "Report page", "Fund ID", "From", "Type of event", "Old name"],
    ".log.csv": ["Report", "Page", "Activity", "First coord ref", "Second coord ref", "First coord",
                 "Second coord", "Level", "Message"],
}


def money(value: float) -> str:
    return f"{round(value, 2):.1f}" if round(value, 2) == round(value) else f"{round(value, 2)}"


def write_csv(path: Path, header: list[str], rows: list[list]) -> None:
    path.parent.mkdir(parents=True, exist_ok=True)
    with path.open("w", newline="", encoding="utf-8") as handle:
        writer = csv.writer(handle, lineterminator="\n")
        writer.writerow(header)
        writer.writerows(["" if cell is None else cell for cell in row] for row in rows)


def fingerprint(root: Path, part: str) -> str:
    """The input-db recipe: `find <part> -type f | LC_ALL=C sort | xargs sha256sum | sha256sum`."""
    files = sorted((p.relative_to(root).as_posix() for p in (root / part).rglob("*") if p.is_file()),
                   key=lambda s: s.encode())
    stream = "".join(f"{hashlib.sha256((root / f).read_bytes()).hexdigest()}  {f}\n" for f in files)
    return hashlib.sha256(stream.encode()).hexdigest()


def input_db(root: Path, rng: random.Random) -> dict:
    companies = root / "companies"
    write_csv(companies / "companies.csv", ["Name", "Bud", "Regex"],
              [[name, name.split()[0].lower(), rf"\b{name.split()[0].lower()}\b"] for name in COMPANIES])
    write_csv(companies / "companies_additional_buds.csv", ["Company name", "Bud"], [])
    write_csv(companies / "companies_additional_regexs.csv", ["Company name", "Regex"], [])
    write_csv(companies / "markets.csv", ["Name"], [["primary"], ["secondary"]])
    write_csv(companies / "tickers.csv", ["Company name", "Symbol", "Market name"],
              [[name, name[:4].upper(), "primary"] for name in COMPANIES[::3]])

    # Overlapping lists: the first 30 companies are spread over the three target lists (many on
    # two, a few on all three); the last ones are only on the old list.
    membership: dict[str, list[str]] = {name: [] for name, *_ in LISTS}
    for index, company in enumerate(COMPANIES):
        if index >= 40:
            membership["ARCHIVE23"].append(company)
            continue
        if index % 2 == 0 or index < 6:
            membership["OHCHR25"].append(company)
        if index % 3 == 0 or 10 <= index < 16:
            membership["DBIO25"].append(company)
        if index % 5 == 1 or index in (2, 12, 30):
            membership["UNSR25"].append(company)
        if not any(company in members for members in membership.values()):
            membership[rng.choice(["OHCHR25", "DBIO25", "UNSR25"])].append(company)
    for company in COMPANIES[36:40]:
        membership["ARCHIVE23"].append(company)

    lists = root / "lists"
    write_csv(lists / "lists.csv", ["Name", "Institution", "Date"], [[n, i, d] for n, i, d, _ in LISTS])
    write_csv(lists / "company_to_list.csv", ["List name", "Company name"],
              [[name, company] for name, *_ in LISTS for company in membership[name]])

    meta = {
        "version": "v0.9.0-demo",
        "sha256": {"companies": fingerprint(root, "companies"), "lists": fingerprint(root, "lists")},
    }
    (root / "metadata.yaml").write_text(
        "schema: v0.0.0\n"
        "info:\n"
        '  description: "Portlight demo input database (fake data)"\n'
        f"  version: {meta['version']}\n"
        "sha256:\n"
        f"  companies: {meta['sha256']['companies']}\n"
        f"  lists: {meta['sha256']['lists']}\n",
        encoding="utf-8",
    )
    target = {c for name, _, _, is_target in LISTS if is_target for c in membership[name]}
    return {"meta": meta, "listed": sorted(target, key=COMPANIES.index)}


def run(output: Path, additional: Path, listed: list[str], meta: dict, rng: random.Random) -> None:
    reports = [(f"{m.split()[0].upper()}-AR25", rng.choice(["2025-06-30", "2025-03-31", "2024-12-31"]),
                rng.choice(["DEMO-IT24", "DEMO-EN23", "DEMO-EN24"])) for m in MANAGERS]
    managers = [[i + 1, reports[i][0], 2, name] for i, name in enumerate(MANAGERS)]
    advisors = [[len(MANAGERS) + i + 1, reports[i][0], 3, name] for i, name in enumerate(ADVISORS)]

    funds, assets, sfdr, renames, links = [], [], [], [], []
    investments, add_infos, adjusted, adjusted_assets = [], {}, [], []
    grouping, bank_map = [], []
    holding_id = 0
    asset_id = 0

    fund_id = 0
    for m_index, manager in enumerate(MANAGERS):
        report, report_date, _ = reports[m_index]
        bank = BANKING_GROUPS[m_index][0]
        kinds = rng.sample(FUND_KINDS, rng.randint(5, 9))
        for k_index, (group, stem, bond_share, (low, high)) in enumerate(kinds):
            fund_id += 1
            page = 20 + k_index * 18
            brand = manager.split()[0]
            name = f"{brand} {stem} Fund"
            funds.append([fund_id, report, page, name, m_index + 1])
            currency = "USD" if (stem in ("Global High Yield", "Technology") and m_index % 3 == 0) else "EUR"
            net = rng.lognormvariate(19.6, 1.0)  # ~ 50 M … 2 bn
            rate = USD_TO_EUR if currency == "USD" else 1.0

            no_assets = fund_id == 17  # one fund whose report gives no net assets
            if not no_assets:
                if rng.random() < 0.35:
                    asset_id += 1
                    older = net * rng.uniform(0.75, 1.1)
                    assets.append([asset_id, report, page + 1, fund_id, "2024-06-30", money(older * 1.02),
                                   money(older * 0.02), money(older), currency])
                asset_id += 1
                assets.append([asset_id, report, page + 1, fund_id, report_date, money(net * 1.015),
                               money(net * 0.015), money(net), currency])
                if fund_id not in (9, 33):  # two funds without adjusted net assets
                    adjusted_assets.append([fund_id, money(net * rate)])
            if rng.random() < 0.7:
                sfdr.append([fund_id, rng.choice(["Art. 6", "Art. 8", "Art. 8", "Art. 9"]), page + 2, report])
            if rng.random() < 0.08:
                renames.append([len(renames) + 1, report, page, fund_id, "2025-01-01", "RENAMING",
                                f"{brand} {stem} Portfolio"])
            links.append([m_index + 1, fund_id])
            if rng.random() < 0.3:
                links.append([rng.choice(advisors)[0], fund_id])

            if not (group == "MONEY" and rng.random() < 0.5) and fund_id != 40:  # fund 40: no group
                grouping.append([group, fund_id])
            bank_map.append([bank, fund_id])
            if group == "MIXED" and stem == "Pension":
                bank_map.append([BANKING_GROUPS[7][0], fund_id])  # distributed by two groups
            elif rng.random() < 0.12:
                bank_map.append([rng.choice([b for b, *_ in BANKING_GROUPS if b != bank]), fund_id])

            # Listed holdings: an exposure share split over a few companies.
            if stem == "Short Term" and rng.random() < 0.6:
                continue  # no listed holding at all
            share = rng.uniform(low, high)
            count = max(1, int(rng.triangular(1, 22, 6)))
            chosen = rng.sample(listed, min(count, len(listed)))
            weights = [rng.paretovariate(1.3) for _ in chosen]
            total = sum(weights)
            for company, weight in zip(chosen, weights):
                holding_id += 1
                value = net * share * weight / total
                bond = rng.random() < bond_share
                holding_currency = currency
                if currency == "EUR" and rng.random() < 0.04:
                    holding_currency = "USD"  # not in the fund's currency: out of the share
                text = f"{company.upper()} {rng.choice(['3.25%', '4%', '5.5%'])} {rng.randint(2027, 2034)}" if bond \
                    else f"{company} {rng.choice(['Ord', 'SpA', 'SA', 'Inc', 'Plc', 'AG'])}"
                quantity = round(value / rng.uniform(5, 400)) if not bond else round(value / 100) * 100
                cost = money(value * rng.uniform(0.7, 1.2)) if rng.random() < 0.5 else None
                investments.append([holding_id, report, page + 4 + holding_id % 6, text, company,
                                    "BOND" if bond else "EQUITY", f"{float(quantity):.1f}", money(value),
                                    holding_currency, round(value / net, 6) if not no_assets else None, fund_id,
                                    cost, holding_currency if cost else None])
                if bond:
                    add_infos[holding_id] = {"maturity": f"{rng.randint(2027, 2034)}-{rng.randint(1, 12):02d}-15",
                                             "interest_rate": rng.choice([0.0325, 0.04, 0.055])}
                if rng.random() > 0.012:  # about one holding in a hundred lacks an adjusted value
                    to_eur = USD_TO_EUR if holding_currency == "USD" else 1.0
                    adjusted.append([holding_id, money(value * to_eur * rng.uniform(0.97, 1.03))])

    write_csv(output / "investments.csv", HEADERS["investments.csv"], investments)
    write_csv(output / "funds.csv", HEADERS["funds.csv"], funds)
    write_csv(output / "funds_assets.csv", HEADERS["funds_assets.csv"], assets)
    write_csv(output / "funds_sfdr_classification.csv", HEADERS["funds_sfdr_classification.csv"], sfdr)
    write_csv(output / "funds_esg_indicators.csv", HEADERS["funds_esg_indicators.csv"], [])
    write_csv(output / "assets_managers.csv", HEADERS["assets_managers.csv"], managers + advisors)
    write_csv(output / "investments_managers_to_funds.csv", HEADERS["investments_managers_to_funds.csv"], links)
    write_csv(output / "funds_change_name.csv", HEADERS["funds_change_name.csv"], renames)
    write_csv(output / ".log.csv", HEADERS[".log.csv"], [])
    (output / "investments_add_infos.yaml").write_text(
        "".join(f"{i}:\n  maturity: '{v['maturity']}'\n  interest_rate: {v['interest_rate']}\n" for i, v in add_infos.items()),
        encoding="utf-8",
    )

    write_csv(additional / "reports.csv", ["Report", "Date", "Format"], [list(r) for r in reports])
    write_csv(additional / "fund_grouping.csv", ["Fund group", "Fund ID"], grouping)
    write_csv(additional / "banking_groups.csv", ["Name", "Country"],
              [[name, country] for name, country, described in BANKING_GROUPS if described])
    write_csv(additional / "banking_groups_to_funds.csv", ["Banking group", "Fund ID"], bank_map)
    write_csv(additional / "adjusted_values.csv", ["Investment ID", "Market value"], adjusted)
    write_csv(additional / "adjusted_fund_assets.csv", ["Fund ID", "Total net assets"], adjusted_assets)
    (additional / "run.json").write_text(json.dumps({
        "schema": "v1",
        "generated_at": "2025-10-01T09:30:00Z",
        "freeports_version": "0.9.0-demo",
        "target_lists": [name for name, _, _, target in LISTS if target],
        "market_values": {"date": MARKET_DATE, "currency": "EUR"},
        "formats_repo": {
            "url": "https://example.org/freeports-formats-demo",
            "description": "Demo formats (fake data)",
            "version": "v0.1.0-demo",
            "validation_sha256": hashlib.sha256(b"portlight demo formats").hexdigest(),
        },
        "input_db": meta,
    }, indent=2) + "\n", encoding="utf-8")
    print(f"{len(funds)} funds, {len(investments)} listed holdings, {len(BANKING_GROUPS)} banking groups")


def main() -> None:
    target = Path(sys.argv[1]) if len(sys.argv) > 1 else Path(__file__).resolve().parent / "data"
    rng = random.Random(SEED)
    db = input_db(target / "input-db", rng)
    run(target / "output", target / "additional", db["listed"], db["meta"], rng)
    print(f"written to {target}")


if __name__ == "__main__":
    main()
