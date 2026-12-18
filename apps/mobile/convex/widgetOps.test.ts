import { describe, expect, it } from "vitest";
import { applyCheck, applyInc, applyItemText, applyOp, applyVote } from "./widgetOps";

describe("applyInc", () => {
  it("adds to a number and treats a missing or broken value as 0", () => {
    expect(applyInc({ n: 4 }, "n", 1)).toEqual({ n: 5 });
    expect(applyInc({}, "n", -2)).toEqual({ n: -2 });
    expect(applyInc({ n: "x" }, "n", 1)).toEqual({ n: 1 });
  });
  it("two changes in a row both count and other fields stay", () => {
    expect(applyInc(applyInc({ n: 0, label: "a" }, "n", 1), "n", 1)).toEqual({ n: 2, label: "a" });
  });
});

describe("closed poll", () => {
  it("ignores votes", () => {
    const poll = { closed: true, opts: [{ t: "A", v: [] }] };
    expect(applyVote(poll, 0, "u1")).toBe(poll);
  });
});

describe("applyVote", () => {
  const poll = {
    q: "?",
    opts: [
      { t: "A", v: ["u1"] },
      { t: "B", v: [] },
    ],
  };
  it("adds a vote, and a second vote on the same option removes it", () => {
    const once = applyVote(poll, 1, "u2");
    expect(once.opts[1].v).toEqual(["u2"]);
    expect(applyVote(once, 1, "u2").opts[1].v).toEqual([]);
  });
  it("moves the vote when someone picks another option (one vote each)", () => {
    const r = applyVote(poll, 1, "u1");
    expect(r.opts.map((o: any) => o.v)).toEqual([[], ["u1"]]);
  });
  it("ignores an option that does not exist and keeps the question", () => {
    expect(applyVote(poll, 5, "u1")).toBe(poll);
    expect(applyVote(poll, -1, "u1")).toBe(poll);
    expect(applyVote(poll, 0, "u3").q).toBe("?");
  });
  it("is a no-op for a state without options", () => {
    expect(applyVote({}, 0, "u")).toEqual({});
  });
});

describe("applyOp", () => {
  it("picks the right operation", () => {
    expect(applyOp({ n: 1 }, { t: "inc", key: "n", by: 2 }, "u")).toEqual({ n: 3 });
    expect(applyOp({ opts: [{ t: "A", v: [] }] }, { t: "vote", option: 0 }, "u").opts[0].v).toEqual(["u"]);
  });
});

describe("checklist ops", () => {
  const list = {
    items: [
      { t: "a", d: false },
      { t: "b", d: false },
    ],
  };
  it("sets one item done without touching the others", () => {
    expect(applyCheck(list, 1, true).items).toEqual([
      { t: "a", d: false },
      { t: "b", d: true },
    ]);
  });
  it("two people ticking different boxes at once both stay ticked", () => {
    expect(applyCheck(applyCheck(list, 0, true), 1, true).items.every((x: any) => x.d)).toBe(true);
  });
  it("renames one item and cuts very long text", () => {
    expect(applyItemText(list, 0, "x").items[0].t).toBe("x");
    expect(applyItemText(list, 0, "y".repeat(500)).items[0].t).toHaveLength(200);
  });
  it("ignores an index outside the list", () => {
    expect(applyCheck(list, 9, true)).toBe(list);
    expect(applyItemText(list, -1, "x")).toBe(list);
    expect(applyCheck({}, 0, true)).toEqual({});
  });
});
