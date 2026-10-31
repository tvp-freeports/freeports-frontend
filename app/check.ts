// The commands that check a part's grants without trusting this site or the node: the run record
// is downloaded from the node, any other part is checked out at the version shown.

import type { GrantsView } from "~/api/types";
import { t } from "~/i18n";

/** `command    # comment`, aligned for a terminal block. */
const line = (command: string, comment?: string) => (comment ? `${command.padEnd(52)} # ${comment}` : command);

export function checkCommands(part: { version: string | null }, model: GrantsView, nodeUrl: string, repoUrl: string | null): string[] {
  const note = t.grants.checkNote;
  if (part.version === null) {
    // A forced replication grants the replay's report with the record: without it beside the
    // record, that grant cannot be checked.
    const replay = model.grants.some((grant) => grant.path === "replay.json");
    return [
      line(`curl -o run.json ${nodeUrl}/data/output/run`),
      ...(replay ? [line(`curl -o replay.json ${nodeUrl}/data/output/replay`, note.replay)] : []),
      line("freeports-validate --repo run.json check-grants --all", note.checkRecord),
      line("freeports-validate --repo run.json who-grants run.json", note.whoGrants),
      line("freeports-validate --repo run.json collect", note.collect),
    ];
  }
  const name = repoUrl?.replace(/\/$/, "").split("/").pop()?.replace(/\.git$/, "");
  return [
    repoUrl ? line(`git clone ${repoUrl} && cd ${name}`) : line(`cd <${t.grants.checkout}>`),
    line(`git checkout ${part.version}`),
    line("freeports-validate check-grants --all", note.checkPart),
    line("freeports-validate who-grants <file>", note.whoGrants),
    line("freeports-validate collect", note.collect),
  ];
}
