import type { GrantsView } from "~/api/types";
import { checkCommands } from "./check";
import tiny from "./testing/grants-tiny.json";

const model = tiny as unknown as GrantsView;
const NODE = "https://node.example.org";

/** The output's model: `run.json` granted, and `replay.json` with it when `forced`. */
function output({ forced }: { forced: boolean }): GrantsView {
  const grant = model.grants[0];
  const grants = [{ ...grant, path: "run.json" }];
  if (forced) grants.push({ ...grant, path: "replay.json" });
  return { ...model, grants };
}

/** The command of each line, without the comment after it. */
const commands = (lines: string[]) => lines.map((line) => line.split("#")[0].trim());

describe("check it yourself, for the run record", () => {
  it("downloads the record, checks every document in it, and collects without options", () => {
    expect(commands(checkCommands({ version: null }, output({ forced: false }), NODE, null))).toEqual([
      `curl -o run.json ${NODE}/data/output/run`,
      "freeports-validate --repo run.json check-grants --all",
      "freeports-validate --repo run.json who-grants run.json",
      "freeports-validate --repo run.json collect",
    ]);
  });

  it("downloads the replay's report beside the record when a grant covers it", () => {
    const lines = commands(checkCommands({ version: null }, output({ forced: true }), NODE, null));
    expect(lines.slice(0, 2)).toEqual([
      `curl -o run.json ${NODE}/data/output/run`,
      `curl -o replay.json ${NODE}/data/output/replay`,
    ]);
    expect(lines[2]).toBe("freeports-validate --repo run.json check-grants --all");
  });
});

describe("check it yourself, for a part with a version", () => {
  it("clones the repository at the version, checks every document, and collects without options", () => {
    const lines = commands(checkCommands({ version: "v0.1.0" }, model, NODE, "https://github.com/example/formats.git"));
    expect(lines).toEqual([
      "git clone https://github.com/example/formats.git && cd formats",
      "git checkout v0.1.0",
      "freeports-validate check-grants --all",
      "freeports-validate who-grants <file>",
      "freeports-validate collect",
    ]);
  });

  it("asks for the checkout when the repository is not known", () => {
    expect(checkCommands({ version: "v1.0.0" }, model, NODE, null)[0]).toBe("cd <the part, at the version shown>");
  });

  it("never downloads the replay's report outside the run record", () => {
    const lines = checkCommands({ version: "v0.1.0" }, output({ forced: true }), NODE, null);
    expect(lines.some((line) => line.includes("replay"))).toBe(false);
  });
});
