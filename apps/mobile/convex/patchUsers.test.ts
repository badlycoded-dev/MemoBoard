import { beforeEach, describe, expect, it, vi } from "vitest";

const auth = vi.hoisted(() => ({ uid: null as string | null }));
vi.mock("@convex-dev/auth/server", () => ({ getAuthUserId: async () => auth.uid }));

import { patch } from "./objects";
import { apply } from "./drafts";

/** Runs a registered Convex mutation's handler directly. */
const run = (fn: any, ctx: any, args: any) => (fn._handler ?? fn.handler)(ctx, args);

/** A fake db: rows by id, no members table entries (the owner edits), and a log of ctx.db.patch calls. */
const makeCtx = (rows: Record<string, any>) => {
  const patches: [string, any][] = [];
  const deleted: string[] = [];
  const ctx: any = {
    db: {
      get: async (id: string) => rows[id] ?? null,
      patch: async (id: string, p: any) => void patches.push([id, p]),
      delete: async (id: string) => void deleted.push(id),
      insert: async () => "new",
      query: () => ({
        withIndex: () => ({ unique: async () => null, take: async () => [] }),
      }),
    },
  };
  return { ctx, patches, deleted };
};

const board = { _id: "b1", ownerId: "owner", access: 2 };
beforeEach(() => {
  auth.uid = "owner";
});

describe("objects.patch uses cleanPatch", () => {
  it("clears null fields, drops undefined ones and stamps updatedAt", async () => {
    const o = { _id: "o1", boardId: "b1", kind: "text" };
    const { ctx, patches } = makeCtx({ b1: board, o1: o });
    const r = await run(patch, ctx, {
      id: "o1",
      patch: { text: "hi", toId: null, w: undefined },
      base: undefined,
    });
    expect(r.status).toBe("ok");
    const [, written] = patches[0];
    expect(written.text).toBe("hi");
    expect("toId" in written && written.toId === undefined).toBe(true);
    expect("w" in written).toBe(false);
    expect(typeof written.updatedAt).toBe("number");
  });
  it("answers gone for a missing item and writes nothing", async () => {
    const { ctx, patches } = makeCtx({ b1: board });
    expect((await run(patch, ctx, { id: "nope", patch: {} })).status).toBe("gone");
    expect(patches).toEqual([]);
  });
});

describe("drafts.apply uses cleanPatch", () => {
  it("applies the saved patch with nulls cleared, then deletes the draft", async () => {
    const d = {
      _id: "d1",
      userId: "owner",
      boardId: "b1",
      objectId: "o1",
      patch: JSON.stringify({ text: "x", toId: null }),
    };
    const { ctx, patches, deleted } = makeCtx({ b1: board, d1: d, o1: { _id: "o1", boardId: "b1" } });
    expect((await run(apply, ctx, { id: "d1" })).status).toBe("ok");
    expect(patches[0][1].text).toBe("x");
    expect(patches[0][1].toId).toBeUndefined();
    expect(deleted).toEqual(["d1"]);
  });
  it("ignores someone else's draft", async () => {
    const d = { _id: "d1", userId: "other", boardId: "b1", objectId: "o1", patch: "{}" };
    const { ctx, patches } = makeCtx({ b1: board, d1: d });
    expect((await run(apply, ctx, { id: "d1" })).status).toBe("gone");
    expect(patches).toEqual([]);
  });
});
