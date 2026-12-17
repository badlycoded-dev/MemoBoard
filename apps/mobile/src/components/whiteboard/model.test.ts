import { describe, expect, it } from "vitest";
import { box, fullScale, handlesOf, hit, isArrow, resized } from "./model";
import type { WbItem } from "./types";

const item = (o: Partial<WbItem>): WbItem => ({
  _id: "a",
  kind: "rect",
  x: 0,
  y: 0,
  w: 200,
  h: 100,
  style: { stroke: "#000", fill: "none", sw: 2, fs: 16, bold: false, tc: "#000" },
  ...o,
});
const map = (...os: WbItem[]) => new Map(os.map((o) => [o._id, o]));
const ids = (o: WbItem) =>
  handlesOf(o, map(o))
    .map((h) => h.id)
    .sort();

describe("handlesOf", () => {
  it("gives shapes all 4 corners, 4 sides and rotation", () => {
    expect(ids(item({}))).toEqual(["e", "n", "ne", "nw", "rot", "s", "se", "sw", "w"].sort());
  });
  it("gives chips (pins that show no content) corners and rotation only", () => {
    expect(ids(item({ kind: "pin" }))).toEqual(["ne", "nw", "rot", "se", "sw"]);
  });
  it("gives opened viewers (shown content) and images full scaling", () => {
    expect(fullScale(item({ kind: "pin", showContent: true }))).toBe(true);
    expect(fullScale(item({ kind: "image" }))).toBe(true);
    expect(ids(item({ kind: "pin", showContent: true }))).toHaveLength(9);
  });
});

describe("resized", () => {
  it("drags a side of a shape, keeping the other side fixed", () => {
    expect(resized(item({}), "e", { x: 300, y: 50 })).toEqual({ x: 0, y: 0, w: 300, h: 100 });
    expect(resized(item({}), "w", { x: -50, y: 50 })).toEqual({ x: -50, y: 0, w: 250, h: 100 });
  });
  it("drags a corner of a shape freely in both directions", () => {
    expect(resized(item({}), "se", { x: 250, y: 400 })).toEqual({ x: 0, y: 0, w: 250, h: 400 });
  });
  it("never shrinks a shape below 30 x 24", () => {
    const r = resized(item({}), "e", { x: -500, y: 50 });
    expect(r.w).toBe(30);
    const s = resized(item({}), "s", { x: 50, y: -500 });
    expect(s.h).toBe(24);
  });
  it("scales an image from a corner proportionally, from a side freely", () => {
    const img = item({ kind: "image" });
    const corner = resized(img, "se", { x: 400, y: 100 });
    expect(corner).toEqual({ x: 0, y: 0, w: 400, h: 200 });
    expect(resized(img, "e", { x: 400, y: 100 })).toEqual({ x: 0, y: 0, w: 400, h: 100 });
  });
  it("scales a chip proportionally with a lower limit", () => {
    const chip = item({ kind: "pin", w: 230, h: 46 });
    const r = resized(chip, "se", { x: 1, y: 1 });
    expect(r.w! / r.h!).toBeCloseTo(230 / 46);
    expect(r.w).toBeCloseTo(230 * 0.3);
  });
  it("moves the end of an arrow and keeps its start", () => {
    const arrow = item({ kind: "arrow", x: 10, y: 10, w: 50, h: 50 });
    expect(resized(arrow, "end", { x: 100, y: 40 })).toEqual({ w: 90, h: 30 });
    expect(resized(arrow, "start", { x: 0, y: 0 })).toEqual({ x: 0, y: 0, w: 60, h: 60 });
  });
  it("turns rotation into whole degrees (0° = pointing up)", () => {
    expect(resized(item({}), "rot", { x: 100, y: -100 })).toEqual({ rot: 0 });
    expect(resized(item({}), "rot", { x: 400, y: 50 })).toEqual({ rot: 90 });
  });
});

describe("box / isArrow / hit", () => {
  it("normalises negative sizes", () => {
    expect(box(item({ x: 100, y: 100, w: -40, h: -20 }))).toEqual({ x: 60, y: 80, w: 40, h: 20 });
  });
  it("knows arrows and lines", () => {
    expect([isArrow("arrow"), isArrow("arrowThick"), isArrow("line"), isArrow("rect")]).toEqual([
      true,
      true,
      true,
      false,
    ]);
  });
  it("hits points inside a shape and misses points outside", () => {
    const r = item({ fill: undefined } as any);
    expect(hit(r, { x: 100, y: 50 }, map(r))).toBe(true);
    expect(hit(r, { x: 900, y: 900 }, map(r))).toBe(false);
  });
});
