// The error boundary of every page: a 404/400 from the backend in its own words, anything else
// as an error.

import { isRouteErrorResponse, useRouteError } from "react-router";
import { ApiError } from "~/api/client";
import { t } from "~/i18n";
import { Code } from "./text";

export default function RouteError() {
  const error = useRouteError();
  const status = error instanceof ApiError ? error.status : isRouteErrorResponse(error) ? error.status : null;
  const message =
    error instanceof Error ? error.message : isRouteErrorResponse(error) ? String(error.data ?? error.statusText) : String(error);
  const title = status === 404 ? t.state.notFoundTitle : status === 0 ? t.state.unreachableTitle : t.state.errorTitle;
  return (
    <div className="mx-auto max-w-2xl rounded-xl border border-line bg-surface p-6">
      <h1 className="text-lg font-semibold text-ink">{title}</h1>
      <p className="mt-2 text-sm text-ink-2">
        <Code text={message} />
      </p>
    </div>
  );
}
