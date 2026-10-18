import { csvCell, toCsv } from "./csv";

describe("csvCell", () => {
  it.each([
    [null, ""],
    [undefined, ""],
    [0.18037426858404976, "0.18037426858404976"],
    ["plain", "plain"],
    ["BETA CORP, CLASS A", '"BETA CORP, CLASS A"'],
    ['say "hi"', '"say ""hi"""'],
    ["two\nlines", '"two\nlines"'],
    [true, "true"],
  ])("%j → %s", (value, expected) => {
    expect(csvCell(value)).toBe(expected);
  });
});

describe("toCsv", () => {
  it("writes the header first and ends every line with CRLF", () => {
    expect(toCsv(["a", "b"], [[1, null], ["x,y", 2]])).toBe('a,b\r\n1,\r\n"x,y",2\r\n');
  });
});
