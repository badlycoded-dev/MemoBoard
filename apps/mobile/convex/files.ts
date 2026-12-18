/**
 * Who uploaded what. A client uploads a file to storage, then calls `track` with its id; the file is counted against the
 * person's storage limit (or deleted again if it does not fit), and removed together with its board.
 */
import { ConvexError, v } from "convex/values";
import { getAuthUserId } from "@convex-dev/auth/server";
import { mutation, query, type MutationCtx, type QueryCtx } from "./_generated/server";
import { editBoard } from "./access";
import { LIMITS } from "./limits";

/** Whether `size` more bytes fit in `max` when `used` are already taken. */
export const fitsQuota = (used: number, size: number, max: number) => used + size <= max;

const usedBy = async (ctx: { db: QueryCtx["db"] }, userId: string) => {
  const rows = await ctx.db
    .query("files")
    .withIndex("by_user", (q) => q.eq("userId", userId))
    .take(5000);
  return rows.reduce((sum, r) => sum + r.size, 0);
};

export const track = mutation({
  args: { storageId: v.id("_storage"), boardId: v.optional(v.id("boards")) },
  handler: async (ctx, { storageId, boardId }) => {
    const uid = await getAuthUserId(ctx);
    if (!uid) throw new Error("Not allowed");
    if (boardId) await editBoard(ctx, boardId);
    const known = await ctx.db
      .query("files")
      .withIndex("by_storage", (q) => q.eq("storageId", storageId))
      .unique();
    if (known) return;
    const meta = await ctx.storage.getMetadata(storageId);
    if (!meta) throw new Error("Upload not found");
    if (!fitsQuota(await usedBy(ctx, uid), meta.size, LIMITS.storagePerUserBytes)) {
      await ctx.storage.delete(storageId);
      throw new ConvexError(
        `You can store up to ${Math.round(LIMITS.storagePerUserBytes / 1024 / 1024)} MB of files. Delete some files or boards first.`,
      );
    }
    await ctx.db.insert("files", { storageId, userId: uid, boardId, size: meta.size, createdAt: Date.now() });
  },
});

/** Bytes the signed-in person has stored, and the limit. */
export const usage = query({
  args: {},
  handler: async (ctx) => {
    const uid = await getAuthUserId(ctx);
    if (!uid) return null;
    return { used: await usedBy(ctx, uid), max: LIMITS.storagePerUserBytes };
  },
});

/** Forget a tracked file (call when the file itself is deleted). */
export async function untrack(ctx: MutationCtx, storageId: string) {
  const row = await ctx.db
    .query("files")
    .withIndex("by_storage", (q) => q.eq("storageId", storageId as any))
    .unique();
  if (row) await ctx.db.delete(row._id);
}
