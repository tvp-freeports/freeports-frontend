import { render, screen, within } from "@testing-library/react";
import type { Traceability } from "~/api/types";
import Signatures from "./Signatures";

type Signature = Traceability["signatures"][number];

const ENGINE_TEXT = "11bc352e45efef5e43c4050609d87d797ea59b9a5e5ce44f7ad9993e898a6a0a";
const OTHER_TEXT = "00cc85392fbdcb554e9f412326ef21a20d9fccb1199273615be6788097dfbcd9";

function signature(overrides: Partial<Signature["methodology"]>, role = "production"): Signature {
  return {
    role,
    signer: { name: "Ada Lovelace", email: "ada@example.org", key: "A".repeat(40) },
    verdict: null,
    methodology: { name: "run production", sha256: ENGINE_TEXT, origin: "internal", carried_sha256: ENGINE_TEXT, ...overrides },
  };
}

describe("the signatures of the run record", () => {
  it("shows beside the role the hash of the text the record carries", () => {
    render(<Signatures signatures={[signature({ carried_sha256: OTHER_TEXT })]} />);
    const role = screen.getByText("produced by");
    const row = role.closest("[data-role-row]") as HTMLElement;
    expect(row).not.toBeNull();
    // The hash is shown in groups of eight characters, the whole value in its title.
    expect(within(row).getByTitle(OTHER_TEXT)).toBeInTheDocument();
    expect(within(row).queryByTitle(ENGINE_TEXT)).toBeNull();
  });

  it("shows no carried hash when the record carries no text of that name", () => {
    render(<Signatures signatures={[signature({ name: "audit", origin: null, carried_sha256: null }, "audit")]} />);
    const row = screen.getByText("audit", { selector: "[data-role-row] *" }).closest("[data-role-row]") as HTMLElement;
    expect(within(row).queryByTitle(ENGINE_TEXT)).toBeNull();
    expect(screen.queryByText("its text is carried by the run record")).toBeNull();
  });

  it("says when nobody has signed", () => {
    render(<Signatures signatures={[]} />);
    expect(screen.getByText("none — nobody has signed this run")).toBeInTheDocument();
  });
});
