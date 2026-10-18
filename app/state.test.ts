import { linkTo, parseLists, serializeLists } from "./state";

describe("parseLists", () => {
  it.each([
    ["", null],
    ["lists=", null],
    ["lists=,,", null],
    ["lists=A", ["A"]],
    ["lists=A,B", ["A", "B"]],
    ["lists=A,%20B%20,A", ["A", "B"]],
  ])("%s → %j", (search, expected) => {
    expect(parseLists(new URLSearchParams(search))).toEqual(expected);
  });
});

describe("serializeLists", () => {
  const targets = ["OHCHR25", "DBIO25", "UNSR"];

  it("omits the parameter when every target list is selected", () => {
    expect(serializeLists(["UNSR", "DBIO25", "OHCHR25"], targets)).toBeNull();
  });

  it("omits the parameter for an empty selection (the default is every list)", () => {
    expect(serializeLists([], targets)).toBeNull();
  });

  it("keeps the order of the target lists and drops names that are not targets", () => {
    expect(serializeLists(["UNSR", "X", "OHCHR25"], targets)).toBe("OHCHR25,UNSR");
  });
});

describe("linkTo", () => {
  const current = new URLSearchParams("api=http%3A%2F%2Fx&lists=A&q=search");

  it("carries api and lists, not page-specific parameters", () => {
    expect(linkTo("/saver", current)).toBe("/saver?api=http%3A%2F%2Fx&lists=A");
  });

  it("adds and removes parameters", () => {
    expect(linkTo("/compare", current, { kind: "funds", lists: null })).toBe(
      "/compare?api=http%3A%2F%2Fx&kind=funds",
    );
  });

  it("gives the bare path when nothing is carried", () => {
    expect(linkTo("/method", new URLSearchParams())).toBe("/method");
  });
});
