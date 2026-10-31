// The frame of every page: profile switch, list selector, data node, traceability footer.
// Its loader reads what every page shares — the run's traceability and the lists.

import { Link, NavLink, Outlet, useLoaderData, useLocation, useRouteLoaderData, useSearchParams } from "react-router";
import type { ShouldRevalidateFunctionArgs } from "react-router";
import type { Route } from "./+types/shell";
import { viewContext } from "~/api/context";
import { ApiError } from "~/api/client";
import type { ListView, Traceability } from "~/api/types";
import type { Backend } from "~/config/runtime";
import { colorFor, useChartTheme } from "~/charts/palette";
import { t } from "~/i18n";
import { linkTo } from "~/state";
import BackendPicker from "~/ui/BackendPicker";
import ListSelector from "~/ui/ListSelector";
import TraceFooter from "~/ui/TraceFooter";
import { Code } from "~/ui/text";

export interface ShellData {
  backend: Backend;
  trace: Traceability | null;
  lists: ListView[];
  problem: { status: number; message: string } | null;
}

export async function clientLoader({ request }: Route.ClientLoaderArgs): Promise<ShellData> {
  const { backend, api } = await viewContext(request);
  try {
    const [trace, lists] = await Promise.all([api.traceability(), api.lists()]);
    return { backend, trace, lists: lists.data, problem: null };
  } catch (error) {
    if (error instanceof ApiError) {
      return { backend, trace: null, lists: [], problem: { status: error.status, message: error.message } };
    }
    throw error;
  }
}

// The run's data changes only with the node: page-to-page navigation keeps it.
export function shouldRevalidate({ currentUrl, nextUrl, defaultShouldRevalidate }: ShouldRevalidateFunctionArgs) {
  if (currentUrl.href === nextUrl.href) return defaultShouldRevalidate; // an explicit revalidation
  return currentUrl.searchParams.get("api") !== nextUrl.searchParams.get("api");
}

export function useShell(): ShellData {
  return useRouteLoaderData("shell") as ShellData;
}

/** Colour of each target list, by its position among the run's target lists. */
export function useListColors(): (name: string) => string {
  const { trace } = useShell();
  const theme = useChartTheme();
  const order = trace?.target_lists.map((list) => list.name) ?? [];
  return (name) => colorFor(theme, order.indexOf(name));
}

/** The currency of the adjusted amounts (`market_values` of `additional.json`), EUR when absent. */
export function useAdjusted(): { currency: string; date: string | null } {
  const { trace } = useShell();
  return { currency: trace?.market_values?.currency ?? "EUR", date: trace?.market_values?.date ?? null };
}

const SECTIONS = [
  { to: "/investor", label: t.nav.investor },
  { to: "/saver", label: t.nav.saver },
  { to: "/compare", label: t.nav.compare },
  { to: "/grants", label: t.nav.grants },
  { to: "/method", label: t.nav.method },
] as const;

export default function Shell() {
  const data = useLoaderData<typeof clientLoader>();
  const [search] = useSearchParams();
  const location = useLocation();

  return (
    <div className="flex min-h-screen flex-col">
      <header className="sticky top-0 z-20 border-b border-line bg-surface/95 backdrop-blur">
        <div className="mx-auto flex max-w-7xl flex-wrap items-center gap-x-4 gap-y-2 px-4 py-2.5">
          <Link to={linkTo("/", search)} className="flex items-center gap-2 font-semibold text-ink">
            <span aria-hidden className="grid size-7 place-items-center rounded-md bg-accent text-sm text-white">
              P
            </span>
            {t.app.name}
          </Link>
          <nav aria-label={t.nav.profileLabel} className="order-last -mx-1 flex w-full gap-1 overflow-x-auto sm:order-none sm:w-auto">
            {SECTIONS.map((section) => (
              <NavLink
                key={section.to}
                to={linkTo(section.to, search)}
                className={({ isActive }) =>
                  `whitespace-nowrap rounded-md px-3 py-1.5 text-sm ${
                    isActive ? "bg-accent/12 font-medium text-accent-ink" : "text-ink-2 hover:bg-plane hover:text-ink"
                  }`
                }
              >
                {section.label}
              </NavLink>
            ))}
          </nav>
          <div className="ml-auto flex items-center gap-2">
            {data.trace && <ListSelector lists={data.lists} targets={data.trace.target_lists.map((l) => l.name)} />}
            <BackendPicker backend={data.backend} />
          </div>
        </div>
      </header>

      <main className="mx-auto w-full max-w-7xl flex-1 px-4 py-6">
        {data.problem ? <NodeProblem problem={data.problem} backend={data.backend} key={location.key} /> : <Outlet />}
      </main>

      {data.trace && <TraceFooter trace={data.trace} />}
    </div>
  );
}

function NodeProblem({ problem, backend }: { problem: NonNullable<ShellData["problem"]>; backend: Backend }) {
  const unreachable = problem.status === 0;
  return (
    <div className="mx-auto max-w-2xl rounded-xl border border-line bg-surface p-6">
      <h1 className="text-lg font-semibold text-ink">{unreachable ? t.state.unreachableTitle : t.state.errorTitle}</h1>
      <p className="mt-2 text-sm text-ink-2">
        <Code text={problem.message} />
      </p>
      <p className="mt-2 text-sm text-ink-2">
        {t.backend.current} <code className="text-ink">{backend.resolved.url}</code> ({t.backend.source[backend.resolved.source]}).{" "}
        {t.state.unreachableBody}
      </p>
      <div className="mt-4">
        <BackendPicker backend={backend} open />
      </div>
    </div>
  );
}
