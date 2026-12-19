import { describe, expect, it } from "vitest";
import { mediaKind, parse } from "./markdownParse";

describe("parse", () => {
  it("reads headings and paragraphs", () => {
    expect(parse("# Title\n\nsome text")).toEqual([
      { t: "h", n: 1, text: "Title" },
      { t: "p", text: "some text" },
    ]);
  });

  it("reads lists with task boxes and numbering", () => {
    const [list] = parse("- a\n- [x] b\n1. c") as any[];
    expect(list.t).toBe("list");
    expect(list.items.map((i: any) => [i.text, i.task, i.done, i.ord])).toEqual([
      ["a", false, false, undefined],
      ["b", true, true, undefined],
      ["c", false, false, "1."],
    ]);
  });

  it("reads quotes and rules", () => {
    expect(parse("> q\n\n---")).toEqual([{ t: "quote", text: "q" }, { t: "hr" }]);
  });

  it("reads tables with column alignment", () => {
    expect(parse("| a | b |\n|---|:-:|\n| 1 | 2 |")).toEqual([
      { t: "table", head: ["a", "b"], rows: [["1", "2"]], align: ["left", "center"] },
    ]);
  });

  it("keeps code fences verbatim and does not parse inside them", () => {
    expect(parse("```js\n# not a heading\n- not a list\n```")).toEqual([
      { t: "code", lang: "js", text: "# not a heading\n- not a list" },
    ]);
  });

  it("reads embed fences and standalone images as media", () => {
    expect(parse("```embed\nhttps://youtu.be/abc\n```")).toEqual([
      { t: "embed", url: "https://youtu.be/abc" },
    ]);
    expect(parse("![pic](a.png)")).toEqual([{ t: "media", alt: "pic", url: "a.png" }]);
  });

  it("returns nothing for empty input", () => {
    expect(parse("")).toEqual([]);
  });
});

describe("mediaKind", () => {
  it("decides by the alt text first, then by the URL without its query", () => {
    expect(mediaKind("clip.mp4", "x")).toBe("video");
    expect(mediaKind("", "https://h/a.mp3?token=1")).toBe("audio");
    expect(mediaKind("photo", "https://h/a.png")).toBe("image");
  });
});

describe("callouts and spoilers", () => {
  it("turns > [!TIP] quotes into callouts (INFO is NOTE, CAUTION is DANGER)", () => {
    expect(parse("> [!TIP] Hint\n> try this\n> and this")).toEqual([
      { t: "callout", kind: "TIP", title: "Hint", text: "try this\nand this" },
    ]);
    expect(parse("> [!info]\n> x")[0]).toMatchObject({ t: "callout", kind: "NOTE", title: "" });
    expect(parse("> [!CAUTION]\n> x")[0]).toMatchObject({ kind: "DANGER" });
  });
  it("keeps ordinary quotes as quotes", () => {
    expect(parse("> just a quote")).toEqual([{ t: "quote", text: "just a quote" }]);
  });
  it("reads :::spoiler blocks up to the closing :::", () => {
    expect(parse(":::spoiler The ending\nHe was the butler.\n\nReally.\n:::\nAfter")).toEqual([
      { t: "spoiler", title: "The ending", text: "He was the butler.\n\nReally." },
      { t: "p", text: "After" },
    ]);
  });
});
