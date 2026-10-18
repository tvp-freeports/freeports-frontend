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

## Data & method

- **Traceability panel**, from `/traceability`: format repository (link, description, version and `validation_sha256` from its `package.yaml`),
  input database version and sha256, target lists with institution and date, market-value date and
  currency, freeports version, run date, whether the input database is consistent with the run, and
  which additional files are missing — with what that switches off.
- How each metric is computed, in plain words, linking to the backend's metrics documentation.
- The lists, with institution and date; the reports, with date and format.

The traceability is also summarised in a **permanent footer** on every page (format-repo version, input-db
version, market-value date, lists), linking to the full panel. When the backend reports warnings,
the footer says so.

## Common rules

- Every EUR total with incomplete coverage carries a visible note ("12 holdings without an
  adjusted value are excluded").
- Every view whose backend answer is `503` (additional file absent) explains what is missing
  instead of showing an empty chart.
- Every holding shows report and page; clicking it opens the Data & method panel at that report.
- Charts: Plotly, kept from the prototype; one colour palette across the site, readable in light
  and dark mode, usable at phone width.
