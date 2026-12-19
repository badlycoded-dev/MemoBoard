/** Whiteboard objects (shapes, text, files, links): add, conflict-checked patch, locks, remove. */
import { untrack } from "./files";
import { partialUpdates } from "./flags";
import { applyOp } from "./widgetOps";
import { LIMITS } from "./limits";
import { release, reserve } from "./counts";
import { query, mutation, type QueryCtx } from "./_generated/server";
import type { Id } from "./_generated/dataModel";
import { paginationOptsValidator } from "convex/server";
import { v } from "convex/values";
import { getAuthUserId } from "@convex-dev/auth/server";
import { cleanPatch, editBoard, heldByOther, noPage, userName, viewBoard } from "./access";

const style = v.object({
  stroke: v.string(),
  fill: v.string(),
  sw: v.number(),
  fs: v.number(),
  bold: v.boolean(),
  tc: v.string(),
  r: v.optional(v.number()),
  dash: v.optional(v.string()),
});
// Optional; null means "clear this field".
const nul = (t: any) => v.optional(v.union(v.null(), t));

/** Title and state of a linked task, read live so the link on the whiteboard always shows the current task. */
const taskInfo = async (ctx: QueryCtx, taskId: Id<"tk_items">) => {
  const t = await ctx.db.get(taskId);
  const board = t ? await ctx.db.get(t.boardId) : null;
  return t
    ? { taskTitle: t.title, taskStatus: t.status, taskBoardPublicId: board?.publicId ?? null }
    : { taskTitle: null, taskStatus: "gone", taskBoardPublicId: null };
};

export const list = query({
  args: { boardId: v.id("boards"), paginationOpts: paginationOptsValidator },
  handler: async (ctx, { boardId, paginationOpts }) => {
    if (!(await viewBoard(ctx, boardId))) return noPage;
    const res = await ctx.db
      .query("wb_objects")
      .withIndex("by_board", (q) => q.eq("boardId", boardId))
      .paginate(paginationOpts);
    return {
      ...res,
      page: await Promise.all(
        res.page.map(async (r) => ({
          ...r,
          fileUrl: r.file ? await ctx.storage.getUrl(r.file.storageId) : null,
          ...(r.taskId ? await taskInfo(ctx, r.taskId) : {}),
        })),
      ),
    };
  },
});
export const add = mutation({
  args: {
    boardId: v.id("boards"),
    kind: v.string(),
    x: v.number(),
    y: v.number(),
    w: v.number(),
    h: v.number(),
    style,
    text: v.optional(v.string()),
    code: v.optional(v.string()),
    hidden: v.optional(v.boolean()),
    showContent: v.optional(v.boolean()),
    url: v.optional(v.string()),
    rot: v.optional(v.number()),
    flipX: v.optional(v.boolean()),
    flipY: v.optional(v.boolean()),
    fromId: v.optional(v.string()),
    toId: v.optional(v.string()),
    file: v.optional(v.object({ storageId: v.id("_storage"), name: v.string() })),
    taskId: v.optional(v.id("tk_items")),
  },
  handler: async (ctx, a) => {
    const board = await editBoard(ctx, a.boardId);
    if (a.taskId) {
      // only a task of the task board this whiteboard is attached to can be linked
      const t = await ctx.db.get(a.taskId);
      if (!t || !board.parentId || t.boardId !== board.parentId)
        throw new Error("That task is not on this board's task board");
    }
    await reserve(
      ctx,
      a.boardId,
      "objects",
      LIMITS.objectsPerBoard,
      `This board holds up to ${LIMITS.objectsPerBoard} items. Delete some to add more.`,
    );
    return ctx.db.insert("wb_objects", { ...a, updatedAt: Date.now() });
  },
});
// Only these fields can change. boardId and kind are immutable; `file` can only be replaced by a file the person uploaded.
// `base` is the updatedAt the client saw when it made the edit. If the object changed since,
// the edit is saved as a draft (max 5 per whiteboard) instead of overwriting the other change.
export const patch = mutation({
  args: {
    id: v.id("wb_objects"),
    base: v.optional(v.number()),
    patch: v.object({
      x: v.optional(v.number()),
      y: v.optional(v.number()),
      w: v.optional(v.number()),
      h: v.optional(v.number()),
      style: v.optional(style),
      text: nul(v.string()),
      code: nul(v.string()),
      url: nul(v.string()),
      hidden: nul(v.boolean()),
      showContent: nul(v.boolean()),
      rot: nul(v.number()),
      flipX: nul(v.boolean()),
      flipY: nul(v.boolean()),
      fromId: nul(v.string()),
      toId: nul(v.string()),
      file: v.optional(v.object({ storageId: v.id("_storage"), name: v.string() })),
    }),
  },
  handler: async (ctx, { id, patch, base }) => {
    const o = await ctx.db.get(id);
    if (!o) return { status: "gone" as const };
    await editBoard(ctx, o.boardId);
    const uid = (await getAuthUserId(ctx))!;
    if (heldByOther(o, uid)) return { status: "locked" as const, by: o.lockedName ?? "Someone" };
    if (partialUpdates() && o.updatedAt !== undefined && base !== o.updatedAt) {
      const n = (
        await ctx.db
          .query("wb_drafts")
          .withIndex("by_board", (q) => q.eq("boardId", o.boardId))
          .take(5)
      ).length;
      if (n >= 5) return { status: "draft_full" as const };
      await ctx.db.insert("wb_drafts", {
        boardId: o.boardId,
        userId: uid,
        objectId: id,
        patch: JSON.stringify(patch),
        baseUpdatedAt: base,
        createdAt: Date.now(),
      });
      return { status: "draft" as const };
    }
    if (patch.file) {
      // Replacing the file: the new one must be an upload of this person (already counted in their storage);
      // the old one is deleted so it does not stay in storage.
      const mine = await ctx.db
        .query("files")
        .withIndex("by_storage", (q) => q.eq("storageId", patch.file!.storageId))
        .unique();
      if (o.kind !== "pin" || !mine || mine.userId !== uid) throw new Error("Not allowed");
      if (o.file && o.file.storageId !== patch.file.storageId) {
        await ctx.storage.delete(o.file.storageId).catch(() => {});
        await untrack(ctx, o.file.storageId);
      }
    }
    const updatedAt = Date.now();
    await ctx.db.patch(id, { ...cleanPatch(patch), updatedAt });
    return { status: "ok" as const, updatedAt };
  },
});
// Widget state (counter value, checklist, timer, votes). Deliberately separate from `patch`:
// last write wins, no conflict drafts, and `updatedAt` stays untouched so it never
// makes another person's pending edit of the same item conflict.
export const widgetState = mutation({
  args: { id: v.id("wb_objects"), state: v.string() },
  handler: async (ctx, { id, state }) => {
    const o = await ctx.db.get(id);
    if (!o || o.kind !== "widget") return;
    await editBoard(ctx, o.boardId);
    if (state.length > 20_000) throw new Error("Widget state too large");
    await ctx.db.patch(id, { code: state });
  },
});
// Atomic widget change (see widgetOps.ts). "inc" (counter, ...) needs edit rights; "vote" only needs the right to view
// the board, so viewers can vote in polls.
export const widgetOp = mutation({
  args: {
    id: v.id("wb_objects"),
    op: v.union(
      v.object({ t: v.literal("inc"), key: v.string(), by: v.number() }),
      v.object({ t: v.literal("vote"), option: v.number() }),
      v.object({ t: v.literal("check"), index: v.number(), done: v.boolean() }),
      v.object({ t: v.literal("item"), index: v.number(), text: v.string() }),
    ),
  },
  handler: async (ctx, { id, op }) => {
    const o = await ctx.db.get(id);
    if (!o || o.kind !== "widget") return;
    const uid = await getAuthUserId(ctx);
    if (!uid) throw new Error("Not signed in");
    if (op.t !== "vote") await editBoard(ctx, o.boardId);
    else if (!(await viewBoard(ctx, o.boardId))) throw new Error("Not allowed");
    let state: Record<string, unknown> = {};
    try {
      state = o.code ? JSON.parse(o.code) : {};
    } catch {
      state = {};
    }
    const code = JSON.stringify(applyOp(state, op, uid));
    if (code.length > 20_000) throw new Error("Widget state too large");
    await ctx.db.patch(id, { code });
  },
});
// Editing lock: taken when an item is selected, refreshed by a heartbeat, released on deselect.
export const lock = mutation({
  args: { id: v.id("wb_objects") },
  handler: async (ctx, { id }) => {
    const o = await ctx.db.get(id);
    if (!o) return { ok: false as const };
    await editBoard(ctx, o.boardId);
    const uid = (await getAuthUserId(ctx))!;
    if (heldByOther(o, uid)) return { ok: false as const, by: o.lockedName ?? "Someone" };
    await ctx.db.patch(id, { lockedBy: uid, lockedName: await userName(ctx, uid), lockedAt: Date.now() });
    return { ok: true as const };
  },
});
export const unlock = mutation({
  args: { id: v.id("wb_objects") },
  handler: async (ctx, { id }) => {
    const o = await ctx.db.get(id);
    if (o && o.lockedBy && o.lockedBy === (await getAuthUserId(ctx)))
      await ctx.db.patch(id, { lockedBy: undefined, lockedName: undefined, lockedAt: undefined });
  },
});
export const remove = mutation({
  args: { id: v.id("wb_objects") },
  handler: async (ctx, { id }) => {
    const o = await ctx.db.get(id);
    if (!o) return;
    await editBoard(ctx, o.boardId);
    if (o.file) {
      await ctx.storage.delete(o.file.storageId).catch(() => {});
      await untrack(ctx, o.file.storageId);
    }
    await ctx.db.delete(id);
    await release(ctx, o.boardId, "objects");
  },
});
export const uploadUrl = mutation({
  args: {},
  handler: async (ctx) => {
    if (!(await getAuthUserId(ctx))) throw new Error("Not allowed");
    return ctx.storage.generateUploadUrl();
  },
});
