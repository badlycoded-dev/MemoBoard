import { describe, expect, it } from "vitest";
import { WIDGETS, safeUrl, stateOf, widgetDef } from "./registry";

describe("widget registry", () => {
  it("has unique kinds, positive sizes and a JSON-safe starting state", () => {
    expect(new Set(WIDGETS.map((w) => w.kind)).size).toBe(WIDGETS.length);
    for (const w of WIDGETS) {
      expect(w.w).toBeGreaterThan(0);
      expect(w.h).toBeGreaterThan(0);
      expect(JSON.parse(JSON.stringify(w.initial()))).toEqual(w.initial());
    }
  });
  it("offers counter, checklist, timer, poll, dice, clock, note and links", () => {
    expect(WIDGETS.map((w) => w.kind)).toEqual([
      "counter",
      "checklist",
      "timer",
      "poll",
      "dice",
      "clock",
      "note",
      "links",
    ]);
  });
  it("starts a die unrolled with 6 sides", () => {
    expect(widgetDef("dice")?.initial()).toEqual({ sides: 6, v: 0, rolls: 0 });
  });
});

describe("stateOf", () => {
  it("parses the saved state", () => {
    expect(stateOf({ text: "counter", code: '{"n":4}' })).toEqual({ n: 4 });
  });
  it("falls back to the starting state when missing or broken", () => {
    expect(stateOf({ text: "counter" })).toEqual({ n: 0 });
    expect(stateOf({ text: "counter", code: "{oops" })).toEqual({ n: 0 });
    expect(stateOf({ text: "nope", code: "{oops" })).toEqual({});
  });
});

describe("safeUrl", () => {
  it("adds https:// when there is no scheme and keeps http, https and mailto", () => {
    expect(safeUrl("example.com/a")).toBe("https://example.com/a");
    expect(safeUrl(" http://x.org ")).toBe("http://x.org");
    expect(safeUrl("mailto:a@b.c")).toBe("mailto:a@b.c");
    expect(safeUrl("localhost:3000")).toBe("https://localhost:3000");
  });
  it("refuses empty input and other schemes", () => {
    expect(safeUrl("")).toBeNull();
    expect(safeUrl("javascript:alert(1)")).toBeNull();
    expect(safeUrl("file:///etc/passwd")).toBeNull();
  });
});
