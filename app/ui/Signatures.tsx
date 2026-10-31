// Who signed the run record, as the record says, not verified (docs/profiles-and-views.md § Data &
// method). The role comes from the methodology's name, and the text under that name is whatever the
// record carries: its hash stands beside the role, so that a text other than the engine's shows.

import type { Traceability } from "~/api/types";
import { t } from "~/i18n";
import Hash from "./Hash";
import { Status } from "./primitives";
import { Code } from "./text";

export default function Signatures({ signatures }: { signatures: Traceability["signatures"] }) {
  if (!signatures.length) return <span className="text-muted">{t.method.noSignatures}</span>;
  return (
    <div className="space-y-2">
      <ul className="space-y-1.5">
        {signatures.map((signature) => (
          <li key={`${signature.signer.key} ${signature.methodology.name}`}>
            <div data-role-row className="flex flex-wrap items-center gap-2">
              <Status tone="neutral">{t.method.role[signature.role] ?? signature.role}</Status>
              {signature.methodology.carried_sha256 && (
                <span className="inline-flex items-baseline gap-1 text-xs text-muted">
                  {t.method.carriedHash} <Hash value={signature.methodology.carried_sha256} />
                </span>
              )}
              <span>
                {signature.signer.name} <span className="text-ink-2">&lt;{signature.signer.email}&gt;</span>
              </span>
              {signature.verdict && (
                <Status tone={signature.verdict === "identical" ? "ok" : "warn"}>
                  {t.method.verdict}: {signature.verdict}
                </Status>
              )}
            </div>
            <div className="text-xs text-muted">
              {signature.methodology.name}
              {signature.methodology.origin === "internal" && <span> · {t.method.carried}</span>}
            </div>
            <div className="text-xs text-muted">
              {t.method.key} <Hash value={signature.signer.key} />
            </div>
          </li>
        ))}
      </ul>
      <p className="text-xs text-ink-2">
        <Code text={t.method.signaturesNote} />
      </p>
    </div>
  );
}
