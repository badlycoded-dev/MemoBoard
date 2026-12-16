import { query, mutation, QueryCtx } from "./_generated/server";
import { Id } from "./_generated/dataModel";
import { v } from "convex/values";
import { getAuthUserId } from "@convex-dev/auth/server";
import { editBoard, heldByOther, userName, viewBoard } from "./access";

// A note board holds ONE markdown document (table nt_docs). The row is created on first lock/save.
// Editing is protected by a whole-document lock (same rule as tasks: 45s without refresh = abandoned),
// so two people never overwrite each other's text.

const docOf = (ctx: QueryCtx, boardId: Id<"boards">) =>
  ctx.db
    .query("nt_docs")
    .withIndex("by_board", (q) => q.eq("boardId", boardId))
    .unique();

/** The document, or null when nothing was written yet / the caller can't view the board. */
export const get = query({
  args: { boardId: v.id("boards") },
  handler: async (ctx, { boardId }) => ((await viewBoard(ctx, boardId)) ? await docOf(ctx, boardId) : null),
});

/** Takes the editing lock (creating the empty document if needed). */
export const lock = mutation({
  args: { boardId: v.id("boards") },
  handler: async (ctx, { boardId }) => {
    await editBoard(ctx, boardId);
    const uid = (await getAuthUserId(ctx))!;
    const d = await docOf(ctx, boardId);
    const mine = { lockedBy: uid, lockedName: await userName(ctx, uid), lockedAt: Date.now() };
    if (!d) {
      await ctx.db.insert("nt_docs", { boardId, content: "", updatedAt: Date.now(), ...mine });
      return { ok: true as const };
    }
    if (heldByOther(d, uid)) return { ok: false as const, by: d.lockedName ?? "Someone" };
    await ctx.db.patch(d._id, mine);
    return { ok: true as const };
  },
});

export const unlock = mutation({
  args: { boardId: v.id("boards") },
  handler: async (ctx, { boardId }) => {
    const d = await docOf(ctx, boardId);
    if (d?.lockedBy && d.lockedBy === (await getAuthUserId(ctx)))
      await ctx.db.patch(d._id, { lockedBy: undefined, lockedName: undefined, lockedAt: undefined });
  },
});

/** Replaces the document text. Refused while someone else holds the lock. */
export const save = mutation({
  args: { boardId: v.id("boards"), content: v.string() },
  handler: async (ctx, { boardId, content }) => {
    await editBoard(ctx, boardId);
    const uid = (await getAuthUserId(ctx))!;
    const d = await docOf(ctx, boardId);
    const meta = { content, updatedAt: Date.now(), updatedBy: uid };
    if (!d) {
      await ctx.db.insert("nt_docs", { boardId, ...meta });
      return { status: "ok" as const };
    }
    if (heldByOther(d, uid)) return { status: "locked" as const, by: d.lockedName ?? "Someone" };
    await ctx.db.patch(d._id, meta);
    return { status: "ok" as const };
  },
});
