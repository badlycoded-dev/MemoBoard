import { describe, expect, it } from "vitest";
import { applyEntry, type HistoryEntry, type Ops } from "./useHistory";

const gone = new Set<string>();
const makeOps = () => {
  const calls: string[] = [];
  let n = 0;
  const ops: Ops = {
    addS: async (a) => (calls.push(`addS ${a.x}`), `s${++n}`),
    rmS: async (a) => void calls.push(`rmS ${a.id}`),
    addO: async (a) => (calls.push(`addO ${a.x}`), `o${++n}`),
    rmO: async (a) => void calls.push(`rmO ${a.id}`),
    patchO: async (a) => void calls.push(`patchO ${a.id} ${JSON.stringify(a.patch)}`),
    boardId: "b",
    markGone: (id) => gone.add(id),
  };
  return { ops, calls };
};

describe("applyEntry", () => {
  it("undo of add removes the item and marks it gone; redo adds it back with a new id", async () => {
    const { ops, calls } = makeOps();
    const e: HistoryEntry = { op: "add", ref: { id: "o0" }, data: { x: 1 } };
    await applyEntry(ops, e, true);
    expect(calls).toEqual(["rmO o0"]);
    expect(gone.has("o0")).toBe(true);
    await applyEntry(ops, e, false);
    expect(calls[1]).toBe("addO 1");
    expect(e.ref.id).toMatch(/^o/);
  });
  it("uses the stroke functions for stroke entries", async () => {
    const { ops, calls } = makeOps();
    await applyEntry(ops, { op: "del", s: true, ref: { id: "s0" }, data: { x: 2 } }, true);
    expect(calls).toEqual(["addS 2"]);
  });
  it("upd patches with `before` on undo and `after` on redo", async () => {
    const { ops, calls } = makeOps();
    const e: HistoryEntry = { op: "upd", ref: { id: "o1" }, before: { w: 1 }, after: { w: 2 } };
    await applyEntry(ops, e, true);
    await applyEntry(ops, e, false);
    expect(calls).toEqual(['patchO o1 {"w":1}', 'patchO o1 {"w":2}']);
  });
  it("batch: redo runs in order, undo in reverse order", async () => {
    const { ops, calls } = makeOps();
    const e: HistoryEntry = {
      op: "batch",
      items: [
        { op: "upd", ref: { id: "a" }, before: {}, after: { k: 1 } },
        { op: "upd", ref: { id: "b" }, before: {}, after: { k: 2 } },
      ],
    };
    await applyEntry(ops, e, false);
    await applyEntry(ops, e, true);
    expect(calls.map((c) => c.split(" ")[1])).toEqual(["a", "b", "b", "a"]);
  });
});
