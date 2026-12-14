# Profiles and views

*Status: implemented — `app/routes/` (one module per page), charts in `app/charts/`.*

## Navigation

A profile switch at the top of every page, always visible, plus the comparison section and the
data/method page:

| Section | Audience | Grouped by | Main backend views |
|---|---|---|---|
| **Investor** | holds shares of a fund | fund (and fund group) | `/funds`, `/funds/{id}`, `/funds/{id}/holdings`, `/fund-groups` |
| **Saver** | keeps money with a bank | banking group | `/banking-groups`, `/banking-groups/{name}`, `/companies` |
| **Compare** | both | funds *or* banking groups, chosen in the page | the same views, several items side by side |
| **Accountability** | both | part, then methodology, contributor or file | `/grants`, `/grants/{part}` |
| **Data & method** | both | — | `/traceability`, `/lists`, `/reports` |

A global **list selector** (the `lists` parameter of the backend, default all target lists) applies
to every section, and its state lives in the URL so that a view can be shared as a link.

## Investor

The question: *does the fund I support invest in companies involved in these activities? How much?
More or less than other funds?*

| Element | Shows | Kind |
|---|---|---|
| fund search | find a fund by name, management company, banking group | autocomplete |
| fund headline | `exposure_pct` as the headline figure, `exposure_eur` beside it with its coverage, number of companies | KPI tiles |
| position among peers | where the fund sits in the distribution of `exposure_pct` of all funds (and of its fund group) | strip/box plot, the fund highlighted |
| by list | exposure per list (union caveat stated in the legend) | horizontal bars |
| by company | which companies make up the exposure | treemap, then table |
| holdings | every listed holding: company, lists as badges, instrument, value, EUR, % of net assets, **report and page** | sortable, filterable table, CSV export |
| ranking | all funds by `exposure_pct`, filterable by management company, banking group, SFDR article | bar chart / table |

## Saver

The question: *how ethically does the institution holding my savings manage money?*

| Element | Shows | Kind |
|---|---|---|
| bank picker | banking groups | list / search |
| bank headline | `exposure_pct` over the group's funds, `exposure_eur`, number of funds and companies, coverage | KPI tiles |
| ranking of banks | every banking group by `exposure_pct` | bar chart |
| inside the bank | banking group → funds → companies | sunburst |
| funds of the bank | each fund with its `exposure_pct`, linking to the investor page of that fund | table |
| top companies | companies the group's funds hold most | bar chart |
| bank × fund overview | the existing bubble chart (banking group × fund, bubble = exposure), kept and improved: readable axes, hover with figures, click-through | bubble chart |

## Compare

Pick 2–5 funds or 2–5 banking groups.

| Element | Shows |
|---|---|
| side-by-side headline | `exposure_pct`, `exposure_eur`, coverage, holdings, companies for each |
| per list | grouped bars, one group per list, one bar per item |
| shared companies | which companies each item holds — a heatmap item × company, with overlap counts |
| detail table | every metric in columns, one row per item, exportable |

## Accountability

The question: *who puts their name to the parts that produced these numbers, and to what?* The
read-only face of `freeports-validate`'s grants (the engine's *Accountability* page says why it
matters), in freeports-validate-qt's vocabulary so the two read alike.

| Element | Shows |
|---|---|
| disclaimer | the grants are **as collected** by whoever deployed the node, on the date given, with their keyring; neither the site nor the node checks the states and signatures |
| part switch | formats repository, engine, input database, run record — those the node serves (`/grants`) |
| summary | version (the run record has none: it is the record itself); whether the grants are tied to the run (*verified*: the files they cover have the run's `validation_sha256`; *declared*: same version only; *not checked*); what `collect` concluded; coverage of the files the methodologies declare; totals; the general methodology |
| **Grants** lens | the pivot: group by any two of methodology, contributor, file, the grants under the third; only what does not hold; a filter |
| **Repository tree** lens | the files where they are, each folder with its count bar; files a methodology covers and nobody granted, faded |
| **Signatures** lens | one row per validation document: who, key fingerprint by four, signature and when it was made, the key in the deployer's keyring, version, counted (⊘ when not) |
| **Methodologies** lens | each one's published page (the rendered page for a Sphinx source), hash, declared paths with their glosses, who adopted which text |
| check it yourself | `git checkout <version>`, `freeports-validate check-grants --all`, `who-grants`, `collect`; for the run record, download `/data/output/run` — and `/data/output/replay` beside it when a grant covers `replay.json`, as a forced replication does — and use `--repo run.json` |

The vocabulary: a state is a mark in a circle — ✓ filled (holds), ✗ **hollow**, a thick ring on a
faint tint (does not hold), ? filled amber (not compared), ! thin ring (warning) — so shape, not
colour alone, tells them apart; a contributor is a round badge with initials, a methodology a
square one, each in a colour fixed by its sorted position; a count bar hatches what does not hold.
A grant holds only when its file is current, its document is counted and its methodology's text
is the one adopted (`app/grants.ts`, the same rules as freeports-validate-qt's `model/derive.py`).

**From a figure to the people behind it.** A fund page and the reports table of Data & method
name who vouches for the format its report was read with: the contributors with a grant on
`tests/formats/<format>/` of the formats repository, each with the verdict of those grants.

The footer names each part's grants and how many do not hold.

## Data & method

- **Traceability panel**, from `/traceability`: the freeports engine (version, the version of its
  `plugin` area, and whether it was built from modified files); the format repository (link,
  description, version, the tool areas it requires such as `freeports.plugin 1.3`, `validation_sha256` from its `package.yaml`, modified or not); the
  input database version and sha256, and whether the node found it *verified* (same files as the
  run), only *declared* (same declared version and fingerprints, different files) or could not
  check it; whether the outputs served are the run's, with a link to the run record
  (`/data/output/run`); target lists with institution and date; market-value date and currency;
  run date; who vouches for the run record — role (produced / replicated), signer, verdict, key and
  the methodology they vouch under, with the sha256 of the text the record carries under that name
  beside the role (the role comes from the name, the text from the record's producer, so the hash is
  what shows a text other than the engine's) — read from the validation documents the record carries,
  shown as written and **not verified**, with the command that verifies them; and
  which additional files are missing — with what that switches off.
  Every check reads as a coloured verdict (✓ green, ▲ amber, ✗ red); hashes are grouped by eight
  characters, selected whole by a click and copied by a button.
- **Run record panel**, from `/data/output/run`: every field of `run.json`, without assuming its
  shape, so a field this site does not know is still shown — the run's date and duration, each
  component with its fingerprints *declared* against *computed* (✓ when equal), the configuration,
  each job with the documents it read (name, file, sha256, size, status), each output with its
  sha256 and whether the node serves that very file, the validation with the texts it carries and
  each document's armoured signature folded; the whole file as JSON at the end. Last on the page and closed,
  as is each of its sections: the reader opens the detail they want. Absent when the run is not
  recorded.
- How each metric is computed, in plain words, linking to the backend's metrics documentation.
- The lists, with institution and date; the reports, with date and format.

The traceability is also summarised in a **permanent footer** on every page (engine version, format-repo version, input-db
version, market-value date, lists, number of signatures — a modified engine or format repository is
marked), linking to the full panel. When the backend reports warnings,
the footer says so.

## Common rules

- Every EUR total with incomplete coverage carries a visible note ("12 holdings without an
  adjusted value are excluded").
- Every view whose backend answer is `503` (additional file absent) explains what is missing
  instead of showing an empty chart.
- Every holding shows report and page; clicking it opens the Data & method panel at that report.
- Charts: Plotly, kept from the prototype; one colour palette across the site, readable in light
  and dark mode, usable at phone width.
