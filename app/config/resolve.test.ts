import { DEFAULT_API_URL, normalizeUrl, parseSiteConfig, resolveBackend } from "./resolve";

describe("resolveBackend", () => {
  const config = { api_url: "https://config.example", nodes: [] };

  describe("order of the sources", () => {
    it("takes ?api= over everything else", () => {
      expect(resolveBackend({ query: "https://q.example", stored: "https://s.example", config })).toEqual({
        url: "https://q.example",
        source: "query",
      });
    });

    it("takes the stored choice over config.json", () => {
      expect(resolveBackend({ query: null, stored: "https://s.example", config })).toEqual({
        url: "https://s.example",
        source: "stored",
      });
    });

    it("takes config.json over the default", () => {
      expect(resolveBackend({ query: null, stored: null, config })).toEqual({
        url: "https://config.example",
        source: "config",
      });
    });

    it("falls back to the development default", () => {
      expect(resolveBackend({ query: null, stored: null, config: null })).toEqual({
        url: DEFAULT_API_URL,
        source: "default",
      });
    });
  });

  describe("empty values give way", () => {
    it("skips an empty ?api=", () => {
      expect(resolveBackend({ query: "  ", stored: "https://s.example", config }).source).toBe("stored");
    });

    it("skips a config without api_url", () => {
      expect(resolveBackend({ query: null, stored: "", config: { nodes: [] } }).source).toBe("default");
    });
  });

  it("strips trailing slashes", () => {
    expect(resolveBackend({ query: "https://q.example/api//", stored: null, config: null }).url).toBe(
      "https://q.example/api",
    );
  });
});

describe("normalizeUrl", () => {
  it.each([
    [null, null],
    [undefined, null],
    ["", null],
    ["   ", null],
    [" http://x:3000/ ", "http://x:3000"],
    ["http://x/a", "http://x/a"],
  ])("%j → %j", (input, expected) => {
    expect(normalizeUrl(input)).toBe(expected);
  });
});

describe("parseSiteConfig", () => {
  it("reads the documented example", () => {
    expect(
      parseSiteConfig({
        api_url: "https://data.example.org/",
        nodes: [
          { name: "Example node", url: "https://data.example.org" },
          { name: "Another node", url: "https://freeports.another.org" },
        ],
      }),
    ).toEqual({
      api_url: "https://data.example.org",
      nodes: [
        { name: "Example node", url: "https://data.example.org" },
        { name: "Another node", url: "https://freeports.another.org" },
      ],
    });
  });

  it("accepts an empty object", () => {
    expect(parseSiteConfig({})).toEqual({ nodes: [] });
  });

  it("drops malformed nodes and names an unnamed one by its URL", () => {
    expect(parseSiteConfig({ nodes: [null, 3, { name: "x" }, { url: "" }, { url: "http://y/" }] })).toEqual({
      nodes: [{ name: "http://y", url: "http://y" }],
    });
  });

  it("ignores a non-string api_url and unknown fields", () => {
    expect(parseSiteConfig({ api_url: 3, extra: true })).toEqual({ nodes: [] });
  });

  it.each([[null], [[]], ["text"], [42]])("refuses %j", (raw) => {
    expect(() => parseSiteConfig(raw)).toThrow(/not a JSON object/);
  });
});
