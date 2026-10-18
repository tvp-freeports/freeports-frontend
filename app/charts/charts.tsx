// The site's charts. Each takes plain rows already shaped by the page; none computes a metric —
// the numbers are the backend's, the charts only place them.

import type { Data } from "plotly.js";
import Plot from "./Plot";
import { useChartTheme } from "./palette";
import { formatCompact, formatPct } from "~/format";

export interface Bar {
  id: string;
  label: string;
  value: number | null;
  /** Shown in the hover beside the value. */
  detail?: string;
  highlight?: boolean;
}

const pctAxis = { tickformat: ".1%", rangemode: "tozero" as const };

/**
 * Horizontal bars, largest first, one colour; a highlighted bar keeps it and the rest recede
 * (emphasis, not a second hue). Unknown values are left out by the caller.
 */
export function RankingBars({
  bars,
  label,
  kind,
  onSelect,
  currency,
}: {
  bars: Bar[];
  label: string;
  kind: "pct" | "amount";
  onSelect?: (id: string) => void;
  currency?: string;
}) {
  const theme = useChartTheme();
  const anyHighlight = bars.some((bar) => bar.highlight);
  const ordered = [...bars].reverse(); // Plotly draws the first category at the bottom
  const format = (v: number | null) => (kind === "pct" ? formatPct(v) : formatCompact(v, currency));
  const data: Data[] = [
    {
      type: "bar",
      orientation: "h",
      y: ordered.map((bar) => bar.id),
      x: ordered.map((bar) => bar.value),
      customdata: ordered.map((bar) => [bar.label, format(bar.value), bar.detail ?? ""]),
      hovertemplate: "<b>%{customdata[0]}</b><br>%{customdata[1]}<br>%{customdata[2]}<extra></extra>",
      text: ordered.map((bar) => format(bar.value)),
      textposition: "outside",
      cliponaxis: false,
      textfont: { color: theme.ink2, size: 11 },
      marker: {
        color: ordered.map((bar) => (!anyHighlight || bar.highlight ? theme.primary : theme.recede)),
        line: { width: 0 },
      },
    },
  ];
  const height = Math.max(160, bars.length * 26 + 40);
  return (
    <Plot
      label={label}
      height={height}
      data={data}
      onClick={onSelect ? (event) => onSelect(String(event.points[0]?.y)) : undefined}
      layout={{
        bargap: 0.25,
        margin: { l: 8, r: 56, t: 4, b: 28 },
        xaxis: kind === "pct" ? { ...pctAxis, showgrid: true } : { rangemode: "tozero", showgrid: true },
        yaxis: {
          // ids are numeric text: without `category` Plotly would place them on a number line
          type: "category",
          categoryorder: "array",
          categoryarray: ordered.map((bar) => bar.id),
          tickvals: ordered.map((bar) => bar.id),
          ticktext: ordered.map((bar) => truncate(bar.label, 34)),
          showgrid: false,
          ticks: "",
        },
      }}
    />
  );
}

/**
 * Where one item sits among its peers: every peer as a dot on one axis, a box for the spread,
 * the item emphasised and labelled.
 */
export function PeerStrip({
  rows,
  label,
}: {
  label: string;
  rows: { name: string; peers: { id: string; label: string; value: number }[]; highlightId: string }[];
}) {
  const theme = useChartTheme();
  const data: Data[] = rows.flatMap((row): Data[] => {
    const others = row.peers.filter((peer) => peer.id !== row.highlightId);
    const self = row.peers.find((peer) => peer.id === row.highlightId);
    return [
      {
        type: "box",
        orientation: "h",
        x: row.peers.map((peer) => peer.value),
        y: row.peers.map(() => row.name),
        name: row.name,
        boxpoints: false,
        hoverinfo: "skip",
        fillcolor: "rgba(0,0,0,0)",
        line: { color: theme.axis, width: 1.5 },
        width: 0.5,
      },
      {
        type: "scatter",
        mode: "markers",
        x: others.map((peer) => peer.value),
        y: others.map(() => row.name),
        customdata: others.map((peer) => [peer.label, formatPct(peer.value)]),
        hovertemplate: "%{customdata[0]}<br>%{customdata[1]}<extra></extra>",
        marker: { color: theme.recede, size: 9, line: { color: theme.surface, width: 1.5 }, opacity: 0.9 },
      },
      ...(self
        ? [
            {
              type: "scatter" as const,
              mode: "text+markers" as const,
              x: [self.value],
              y: [row.name],
              text: [formatPct(self.value)],
              textposition: "top center" as const,
              textfont: { color: theme.ink, size: 12 },
              customdata: [[self.label, formatPct(self.value)]],
              hovertemplate: "<b>%{customdata[0]}</b><br>%{customdata[1]}<extra></extra>",
              marker: { color: theme.primary, size: 14, line: { color: theme.surface, width: 2 } },
            },
          ]
        : []),
    ];
  });
  return (
    <Plot
      label={label}
      height={Math.max(130, rows.length * 80 + 50)}
      data={data}
      layout={{
        margin: { l: 8, r: 16, t: 8, b: 28 },
        xaxis: { ...pctAxis, showgrid: true },
        yaxis: { showgrid: false, ticks: "", autorange: "reversed" },
      }}
    />
  );
}

/** One bar per list, each in its list's colour (identity), the name beside it. */
export function ListBars({
  rows,
  label,
  kind,
  currency,
}: {
  label: string;
  rows: { list: string; value: number | null; color: string; detail?: string }[];
  kind: "pct" | "amount";
  currency?: string;
}) {
  const theme = useChartTheme();
  const format = (v: number | null) => (kind === "pct" ? formatPct(v) : formatCompact(v, currency));
  const ordered = [...rows].reverse();
  return (
    <Plot
      label={label}
      height={Math.max(120, rows.length * 34 + 40)}
      data={[
        {
          type: "bar",
          orientation: "h",
          y: ordered.map((row) => row.list),
          x: ordered.map((row) => row.value),
          text: ordered.map((row) => format(row.value)),
          textposition: "outside",
          cliponaxis: false,
          textfont: { color: theme.ink2, size: 11 },
          customdata: ordered.map((row) => [format(row.value), row.detail ?? ""]),
          hovertemplate: "<b>%{y}</b><br>%{customdata[0]}<br>%{customdata[1]}<extra></extra>",
          marker: { color: ordered.map((row) => row.color) },
        },
      ]}
      layout={{
        bargap: 0.35,
        margin: { l: 8, r: 56, t: 4, b: 28 },
        xaxis: kind === "pct" ? { ...pctAxis, showgrid: true } : { rangemode: "tozero", showgrid: true },
        yaxis: { type: "category", categoryorder: "array", categoryarray: ordered.map((row) => row.list), showgrid: false, ticks: "" },
      }}
    />
  );
}

/** Part-to-whole of one amount by company: a treemap in one hue, darker for larger. */
export function CompanyTreemap({
  label,
  rows,
  currency,
  onSelect,
}: {
  label: string;
  rows: { name: string; value: number; detail: string }[];
  currency?: string;
  onSelect?: (name: string) => void;
}) {
  const theme = useChartTheme();
  const total = rows.reduce((sum, row) => sum + row.value, 0);
  return (
    <Plot
      label={label}
      height={360}
      onClick={onSelect ? (event) => {
        const name = (event.points[0] as unknown as { label?: string })?.label;
        if (name) onSelect(name);
      } : undefined}
      data={[
        {
          type: "treemap",
          // An explicit root, drawn as the surface: with every company at the top level Plotly
          // would add a dark implicit one.
          ids: ["root", ...rows.map((row) => row.name)],
          labels: ["", ...rows.map((row) => row.name)],
          parents: ["", ...rows.map(() => "root")],
          values: [total, ...rows.map((row) => row.value)],
          branchvalues: "total",
          customdata: [
            ["", "", ""],
            ...rows.map((row) => [formatCompact(row.value, currency), row.detail, formatPct(total ? row.value / total : null)]),
          ],
          texttemplate: "<b>%{label}</b><br>%{customdata[0]}",
          hovertemplate: "<b>%{label}</b><br>%{customdata[0]} (%{customdata[2]} of the amount)<br>%{customdata[1]}<extra></extra>",
          marker: {
            colors: [theme.surface, ...rows.map((row) => sequentialColor(theme, row.value / (rows[0]?.value || 1)))],
            line: { color: theme.surface, width: 2 },
          },
          tiling: { pad: 2 },
          pathbar: { visible: false },
        } as Data,
      ]}
      layout={{ margin: { l: 0, r: 0, t: 0, b: 0 } }}
    />
  );
}

/** A step of the sequential ramp for a fraction of the largest value (0 → lightest). */
export function sequentialColor(theme: ReturnType<typeof useChartTheme>, fraction: number): string {
  const steps = theme.sequential.slice(1);
  return steps[Math.min(steps.length - 1, Math.max(0, Math.round(Math.sqrt(Math.max(0, fraction)) * (steps.length - 1))))];
}

export function truncate(text: string, max: number): string {
  return text.length > max ? `${text.slice(0, max - 1)}…` : text;
}

export interface Bubble {
  fundId: number;
  fund: string;
  group: string;
  pct: number;
  amount: number | null;
}

/**
 * The prototype's bank × fund overview, made readable: one row per banking group, each of its
 * funds a bubble placed by its share of net assets and sized by its amount. Click opens the fund.
 */
export function BankFundBubbles({
  bubbles,
  groups,
  label,
  currency,
  onSelect,
}: {
  bubbles: Bubble[];
  groups: string[];
  label: string;
  currency: string;
  onSelect?: (fundId: number) => void;
}) {
  const theme = useChartTheme();
  const max = Math.max(1, ...bubbles.map((b) => b.amount ?? 0));
  const ordered = [...groups].reverse();
  return (
    <Plot
      label={label}
      height={Math.max(200, groups.length * 56 + 60)}
      onClick={onSelect ? (event) => {
        const id = (event.points[0]?.customdata as unknown as [number] | undefined)?.[0];
        if (id !== undefined) onSelect(id);
      } : undefined}
      data={[
        {
          type: "scatter",
          mode: "markers",
          x: bubbles.map((b) => b.pct),
          y: bubbles.map((b) => b.group),
          customdata: bubbles.map((b) => [b.fundId, b.fund, formatPct(b.pct), formatCompact(b.amount, currency)]) as unknown as number[],
          hovertemplate: "<b>%{customdata[1]}</b><br>%{y}<br>%{customdata[2]} of net assets<br>%{customdata[3]}<extra></extra>",
          marker: {
            size: bubbles.map((b) => b.amount ?? 0),
            sizemode: "area",
            sizeref: (2 * max) / 34 ** 2,
            sizemin: 5,
            color: theme.primary,
            opacity: 0.75,
            line: { color: theme.surface, width: 1.5 },
          },
        },
      ]}
      layout={{
        margin: { l: 8, r: 24, t: 8, b: 32 },
        xaxis: { ...pctAxis, showgrid: true, title: { text: "Share of the fund's net assets" } },
        yaxis: { type: "category", categoryorder: "array", categoryarray: ordered, showgrid: true, ticks: "" },
      }}
    />
  );
}

export interface SunburstNode {
  id: string;
  label: string;
  parent: string;
  value: number;
  hover: string;
}

/** Banking group → funds → companies, sized by amount; one hue per fund ring segment family. */
export function Sunburst({ nodes, label }: { nodes: SunburstNode[]; label: string }) {
  const theme = useChartTheme();
  const level = (node: SunburstNode) => (node.parent === "" ? 0 : nodes.find((n) => n.id === node.parent)?.parent === "" ? 1 : 2);
  return (
    <Plot
      label={label}
      height={460}
      data={[
        {
          type: "sunburst",
          ids: nodes.map((n) => n.id),
          labels: nodes.map((n) => truncate(n.label, 28)),
          parents: nodes.map((n) => n.parent),
          values: nodes.map((n) => n.value),
          branchvalues: "total",
          customdata: nodes.map((n) => n.hover),
          hovertemplate: "%{customdata}<extra></extra>",
          marker: {
            colors: nodes.map((n) => [theme.surface, theme.sequential[4], theme.sequential[theme.scheme === "dark" ? 2 : 1]][level(n)]),
            line: { color: theme.surface, width: 2 },
          },
          insidetextfont: { color: nodes.map((n) => (level(n) === 1 ? "#ffffff" : theme.ink)), size: 11 },
          insidetextorientation: "radial",
          maxdepth: 3,
        } as Data,
      ]}
      layout={{ margin: { l: 0, r: 0, t: 0, b: 0 } }}
    />
  );
}

/** One group per list, one bar per compared item in the item's colour; a legend names them. */
export function GroupedBars({
  groups,
  series,
  label,
}: {
  label: string;
  groups: string[];
  series: { name: string; color: string; values: (number | null)[] }[];
}) {
  const theme = useChartTheme();
  return (
    <Plot
      label={label}
      height={Math.max(220, groups.length * 40 * Math.max(1, series.length / 2) + 80)}
      data={series.map((s) => ({
        type: "bar" as const,
        orientation: "h" as const,
        name: truncate(s.name, 40),
        y: groups,
        x: s.values,
        marker: { color: s.color, line: { color: theme.surface, width: 1 } },
        customdata: s.values.map((v) => [s.name, formatPct(v)]),
        hovertemplate: "<b>%{customdata[0]}</b><br>%{y}: %{customdata[1]}<extra></extra>",
      }))}
      layout={{
        barmode: "group",
        bargap: 0.3,
        bargroupgap: 0.08,
        showlegend: true,
        legend: { orientation: "h", y: -0.18, font: { color: theme.ink2 } },
        margin: { l: 8, r: 16, t: 4, b: 28 },
        xaxis: { ...pctAxis, showgrid: true },
        yaxis: { type: "category", categoryorder: "array", categoryarray: [...groups].reverse(), showgrid: false, ticks: "" },
      }}
    />
  );
}

/** Items × companies, the amount as a one-hue ramp; an empty cell is "not held". */
export function SharedHeatmap({
  items,
  rows,
  label,
  currency,
}: {
  label: string;
  items: string[];
  rows: { company: string; holders: number; amounts: (number | null)[] }[];
  currency: string;
}) {
  const theme = useChartTheme();
  const x = rows.map((row) => `${truncate(row.company, 22)} (${row.holders})`);
  return (
    <Plot
      label={label}
      height={Math.max(200, items.length * 44 + 150)}
      data={[
        {
          type: "heatmap",
          x,
          y: items.map((item) => truncate(item, 30)),
          z: items.map((_, i) => rows.map((row) => row.amounts[i])),
          customdata: items.map((item, i) =>
            rows.map((row) => [item, row.company, row.amounts[i] === null ? "not held" : formatCompact(row.amounts[i], currency)]),
          ) as unknown as number[][],
          hovertemplate: "<b>%{customdata[1]}</b><br>%{customdata[0]}<br>%{customdata[2]}<extra></extra>",
          colorscale: theme.sequential.slice(1).map((color, i, all) => [i / (all.length - 1), color]),
          hoverongaps: false,
          xgap: 2,
          ygap: 2,
          colorbar: { thickness: 10, outlinewidth: 0, tickfont: { color: theme.muted, size: 10 } },
        } as Data,
      ]}
      layout={{
        margin: { l: 8, r: 8, t: 4, b: 8 },
        xaxis: { tickangle: -45, showgrid: false, type: "category" },
        yaxis: { showgrid: false, autorange: "reversed", type: "category" },
      }}
    />
  );
}
