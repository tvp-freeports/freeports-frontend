// A hash shown so that a person can read and compare it: groups of eight characters, the whole
// value selected by one click (the gaps are spacing, not text) and a copy button.

import { useState } from "react";
import { t } from "~/i18n";

/** Groups of `size` characters, the last one shorter. */
export function hashChunks(value: string, size = 8): string[] {
  const chunks: string[] = [];
  for (let i = 0; i < value.length; i += size) chunks.push(value.slice(i, i + size));
  return chunks;
}

/** A sha256 or a key fingerprint: 40 hexadecimal characters or more. */
export function isHash(value: unknown): value is string {
  return typeof value === "string" && /^[0-9a-f]{40,}$/i.test(value);
}

export default function Hash({ value }: { value: string | null | undefined }) {
  const [copied, setCopied] = useState(false);
  if (!value) return <span className="text-muted">{t.method.unknown}</span>;
  const copy = () => {
    void navigator.clipboard?.writeText(value).then(() => {
      setCopied(true);
      setTimeout(() => setCopied(false), 1500);
    });
  };
  return (
    <span className="inline-flex max-w-full flex-wrap items-baseline gap-x-2">
      <code className="select-all font-mono text-[0.8rem] leading-relaxed text-ink" title={value}>
        {hashChunks(value).map((chunk, index) => (
          <span key={index} className="mr-1.5 inline-block last:mr-0">
            {chunk}
          </span>
        ))}
      </code>
      <button type="button" onClick={copy} className="text-xs text-accent-ink hover:underline">
        {copied ? t.record.copied : t.record.copy}
      </button>
    </span>
  );
}
