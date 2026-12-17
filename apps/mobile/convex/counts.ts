/**
 * Per-board counters (objects, tasks) kept in their own table, so checking a limit reads one row instead of
 * up to `max` documents. Boards created before counters existed get theirs the first time it is needed.
 * The counters live in a separate table (not on `boards`) so a change never refreshes board lists.
 */
import { ConvexError } from "convex/values";
import type { MutationCtx } from "./_generated/server";
import type { Id } from "./_generated/dataModel";

export type CountKey = "objects" | "tasks";
const TABLE: Record<CountKey, "wb_objects" | "tk_items"> = { objects: "wb_objects", tasks: "tk_items" };

const rowOf = (ctx: MutationCtx, boardId: Id<"boards">) =>
  ctx.db
    .query("board_counts")
    .withIndex("by_board", (q) => q.eq("boardId", boardId))
    .unique();

/** First use on an old board: count what is there (capped at `max`). */
const firstCount = async (ctx: MutationCtx, boardId: Id<"boards">, key: CountKey, max: number) =>
  (
    await ctx.db
      .query(TABLE[key])
      .withIndex("by_board", (q) => q.eq("boardId", boardId))
      .take(max)
  ).length;

const store = async (
  ctx: MutationCtx,
  row: Awaited<ReturnType<typeof rowOf>>,
  boardId: Id<"boards">,
  key: CountKey,
  n: number,
) => {
  if (row) await ctx.db.patch(row._id, { [key]: n });
  else await ctx.db.insert("board_counts", { boardId, [key]: n });
};

/** Takes one place of `max` for `key`, or throws `message` when the board is full. Call right before inserting. */
export async function reserve(
  ctx: MutationCtx,
  boardId: Id<"boards">,
  key: CountKey,
  max: number,
  message: string,
) {
  const row = await rowOf(ctx, boardId);
  const now = row?.[key] ?? (await firstCount(ctx, boardId, key, max));
  if (now >= max) throw new ConvexError(message);
  await store(ctx, row, boardId, key, now + 1);
}

/** Gives a place back. Call right after deleting. Does nothing if the counter was never started. */
export async function release(ctx: MutationCtx, boardId: Id<"boards">, key: CountKey) {
  const row = await rowOf(ctx, boardId);
  const now = row?.[key];
  if (row && now !== undefined) await ctx.db.patch(row._id, { [key]: Math.max(0, now - 1) });
}
