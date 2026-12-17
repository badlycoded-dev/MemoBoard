import { ConvexError } from "convex/values";
import { describe, expect, it } from "vitest";
import { release, reserve } from "./counts";

/** Fake db: one board_counts row, and `existing` documents in the counted table. */
const fakeCtx = (existing: number, row: Record<string, any> | null = null) => {
  const state = { row, inserts: 0 };
  const ctx: any = {
    db: {
      query: (table: string) => ({
        withIndex: () =>
          table === "board_counts"
            ? { unique: async () => state.row }
            : { take: async (n: number) => Array.from({ length: Math.min(n, existing) }) },
      }),
      insert: async (_t: string, doc: any) => {
        state.row = { _id: "r1", ...doc };
        state.inserts++;
      },
      patch: async (_id: string, patch: any) => {
        state.row = { ...state.row, ...patch };
      },
    },
  };
  return { ctx, state };
};

describe("reserve", () => {
  it("counts an old board once, then keeps counting in its row", async () => {
    const { ctx, state } = fakeCtx(5);
    await reserve(ctx, "b" as any, "objects", 10, "full");
    expect(state.row?.objects).toBe(6);
    await reserve(ctx, "b" as any, "objects", 10, "full");
    expect(state.row?.objects).toBe(7);
    expect(state.inserts).toBe(1);
  });
  it("throws the message once the board is full and leaves the counter alone", async () => {
    const { ctx, state } = fakeCtx(0, { _id: "r1", boardId: "b", objects: 10 });
    const err = await reserve(ctx, "b" as any, "objects", 10, "full").catch((e) => e);
    expect(err).toBeInstanceOf(ConvexError);
    expect(err.data).toBe("full");
    expect(state.row?.objects).toBe(10);
  });
  it("counts objects and tasks separately", async () => {
    const { ctx, state } = fakeCtx(0, { _id: "r1", boardId: "b", objects: 3 });
    await reserve(ctx, "b" as any, "tasks", 10, "full");
    expect(state.row).toMatchObject({ objects: 3, tasks: 1 });
  });
});

describe("release", () => {
  it("gives a place back but never goes below zero", async () => {
    const { ctx, state } = fakeCtx(0, { _id: "r1", boardId: "b", tasks: 1 });
    await release(ctx, "b" as any, "tasks");
    await release(ctx, "b" as any, "tasks");
    expect(state.row?.tasks).toBe(0);
  });
  it("does nothing when the counter was never started", async () => {
    const { ctx, state } = fakeCtx(4);
    await release(ctx, "b" as any, "objects");
    expect(state.row).toBeNull();
  });
});
