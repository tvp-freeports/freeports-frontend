// A disclosure that floats under its button; closes on Escape and on a click outside.

import { useEffect, useRef } from "react";
import type { ReactNode } from "react";

export default function Popover({
  summary,
  children,
  label,
  align = "right",
  defaultOpen = false,
}: {
  summary: ReactNode;
  children: ReactNode;
  label: string;
  align?: "left" | "right";
  defaultOpen?: boolean;
}) {
  const ref = useRef<HTMLDetailsElement>(null);

  useEffect(() => {
    function close(event: Event) {
      const details = ref.current;
      if (!details?.open) return;
      if (event instanceof KeyboardEvent ? event.key === "Escape" : !details.contains(event.target as Node)) {
        details.open = false;
      }
    }
    document.addEventListener("mousedown", close);
    document.addEventListener("keydown", close);
    return () => {
      document.removeEventListener("mousedown", close);
      document.removeEventListener("keydown", close);
    };
  }, []);

  return (
    <details ref={ref} className="relative" open={defaultOpen}>
      <summary
        aria-label={label}
        className="flex cursor-pointer list-none items-center gap-1.5 rounded-md border border-line bg-surface px-2.5 py-1.5 text-sm text-ink hover:bg-plane [&::-webkit-details-marker]:hidden"
      >
        {summary}
        <span aria-hidden className="text-muted">▾</span>
      </summary>
      <div
        // On a phone the panel spans the window (16px gutters): anchored to its button it would
        // run off one edge.
        className={`z-30 mt-1 max-h-[70vh] overflow-auto rounded-lg border border-line bg-surface p-3 shadow-lg max-sm:fixed max-sm:inset-x-4 sm:absolute sm:w-[22rem] ${
          align === "right" ? "sm:right-0" : "sm:left-0"
        }`}
      >
        {children}
      </div>
    </details>
  );
}
