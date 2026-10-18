// Which data node the pages read from: the nodes offered by config.json, any other URL, or back
// to the site's default. The choice is remembered in this browser (docs/configuration.md).

import { useState } from "react";
import { useLocation, useNavigate, useRevalidator } from "react-router";
import type { Backend } from "~/config/runtime";
import { storeBackend } from "~/config/runtime";
import { normalizeUrl } from "~/config/resolve";
import { t } from "~/i18n";
import Popover from "./Popover";
import { buttonClass } from "./primitives";

function host(url: string): string {
  try {
    return new URL(url).host;
  } catch {
    return url;
  }
}

function useSwitchBackend() {
  const location = useLocation();
  const navigate = useNavigate();
  const revalidator = useRevalidator();
  return (url: string | null) => {
    storeBackend(url);
    const search = new URLSearchParams(location.search);
    if (search.has("api")) {
      // ?api= outranks the stored choice: drop it so the choice takes effect.
      search.delete("api");
      const query = search.toString();
      navigate(`${location.pathname}${query ? `?${query}` : ""}`);
    } else {
      revalidator.revalidate();
    }
  };
}

export function BackendForm({ backend }: { backend: Backend }) {
  const switchTo = useSwitchBackend();
  const [custom, setCustom] = useState("");
  const current = backend.resolved.url;
  const nodes = backend.config?.nodes ?? [];

  return (
    <div className="space-y-3 text-sm">
      <div>
        <div className="text-xs text-muted">{t.backend.current}</div>
        <div className="break-all font-medium text-ink">{current}</div>
        <div className="text-xs text-muted">{t.backend.source[backend.resolved.source]}</div>
      </div>
      {backend.problem && <p className="text-xs text-warn">{t.backend.configProblem(backend.problem)}</p>}
      {nodes.length > 0 && (
        <ul className="space-y-1">
          {nodes.map((node) => (
            <li key={node.url}>
              <button
                type="button"
                onClick={() => switchTo(node.url)}
                aria-current={node.url === current ? "true" : undefined}
                className={`w-full rounded-md px-2 py-1.5 text-left hover:bg-plane ${node.url === current ? "bg-accent/10" : ""}`}
              >
                <div className="text-ink">{node.name}</div>
                <div className="break-all text-xs text-muted">{node.url}</div>
              </button>
            </li>
          ))}
        </ul>
      )}
      <form
        className="flex gap-2"
        onSubmit={(event) => {
          event.preventDefault();
          const url = normalizeUrl(custom);
          if (url) switchTo(url);
        }}
      >
        <input
          type="url"
          value={custom}
          onChange={(event) => setCustom(event.target.value)}
          placeholder={t.backend.placeholder}
          aria-label={t.backend.custom}
          className="min-w-0 flex-1 rounded-md border border-line bg-surface px-2 py-1.5 text-ink placeholder:text-muted"
        />
        <button type="submit" className={buttonClass}>
          {t.backend.use}
        </button>
      </form>
      {backend.resolved.source !== "config" && backend.resolved.source !== "default" && (
        <button type="button" onClick={() => switchTo(null)} className="text-xs text-accent-ink underline">
          {t.backend.forget}
        </button>
      )}
    </div>
  );
}

export default function BackendPicker({ backend, open = false }: { backend: Backend; open?: boolean }) {
  if (open) return <BackendForm backend={backend} />;
  return (
    <Popover
      label={t.backend.label}
      summary={
        <>
          <span aria-hidden className="size-2 rounded-full bg-[#0ca30c]" />
          <span className="max-w-[10rem] truncate">{host(backend.resolved.url)}</span>
        </>
      }
    >
      <BackendForm backend={backend} />
    </Popover>
  );
}
