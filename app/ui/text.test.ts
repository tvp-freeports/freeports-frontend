import { splitCode } from "./text";

describe("splitCode", () => {
  it("separates backticked names", () => {
    expect(splitCode("`a.csv` refers to Fund ID 9: `b`")).toEqual([
      { code: true, text: "a.csv" },
      { code: false, text: " refers to Fund ID 9: " },
      { code: true, text: "b" },
    ]);
  });

  it("leaves an unpaired backtick as text", () => {
    expect(splitCode("it`s")).toEqual([{ code: false, text: "it`s" }]);
  });
});
