import { query, mutation, QueryCtx } from "./_generated/server";
import { Id } from "./_generated/dataModel";
import { ConvexError, v } from "convex/values";
import { getAuthUserId } from "@convex-dev/auth/server";
import { editBoard, heldByOther, userName, viewBoard } from "./access";

// A notebook (a board of type "note") holds up to MAX_PAGES markdown pages (table nt_docs, one row per page).
// Editing is protected by a whole-page lock (same rule as tasks: 45s without refresh = abandoned),
// so two people never overwrite each other's text. Pages made before notebooks had several pages have no
// title or order: they are shown as "Page 1", "Page 2", ... in creation order.

export const MAX_PAGES = 50;

const pagesOf = async (ctx: QueryCtx, boardId: Id<"boards">) =>
  (
    await ctx.db
      .query("nt_docs")
      .withIndex("by_board", (q) => q.eq("boardId", boardId))
      .take(MAX_PAGES + 1)
  ).sort((a, b) => (a.order ?? 0) - (b.order ?? 0) || a._creationTime - b._creationTime);

/** The page's title, or "Page N" for pages without one. */
export const pageTitle = (title: string | undefined, index: number) => title?.trim() || `Page ${index + 1}`;

/** The pages of a notebook in order (without their text), or [] when the caller can't view the board. */
export const pages = query({
  args: { boardId: v.id("boards") },
  handler: async (ctx, { boardId }) => {
    if (!(await viewBoard(ctx, boardId))) return [];
    return (await pagesOf(ctx, boardId)).map((d, i) => ({
      _id: d._id,
      title: pageTitle(d.title, i),
      updatedAt: d.updatedAt,
      lockedBy: d.lockedBy,
      lockedName: d.lockedName,
      lockedAt: d.lockedAt,
    }));
  },
});

/** One page with its text, or null when it does not exist / the caller can't view the board. */
export const get = query({
  args: { pageId: v.id("nt_docs") },
  handler: async (ctx, { pageId }) => {
    const d = await ctx.db.get(pageId);
    return d && (await viewBoard(ctx, d.boardId)) ? d : null;
  },
});

/** Adds an empty page at the end. */
export const addPage = mutation({
  args: { boardId: v.id("boards"), title: v.optional(v.string()) },
  handler: async (ctx, { boardId, title }) => {
    await editBoard(ctx, boardId);
    const all = await pagesOf(ctx, boardId);
    if (all.length >= MAX_PAGES) throw new ConvexError(`A notebook holds up to ${MAX_PAGES} pages.`);
    const order = all.length ? Math.max(...all.map((p, i) => p.order ?? i)) + 1 : 0;
    return ctx.db.insert("nt_docs", {
      boardId,
      title: title?.trim() || undefined,
      order,
      content: "",
      updatedAt: Date.now(),
    });
  },
});

export const renamePage = mutation({
  args: { pageId: v.id("nt_docs"), title: v.string() },
  handler: async (ctx, { pageId, title }) => {
    const d = await ctx.db.get(pageId);
    if (!d) return;
    await editBoard(ctx, d.boardId);
    await ctx.db.patch(pageId, { title: title.trim().slice(0, 80) || undefined });
  },
});

/** Deletes a page. The last page of a notebook cannot be deleted (clear it instead). */
export const removePage = mutation({
  args: { pageId: v.id("nt_docs") },
  handler: async (ctx, { pageId }) => {
    const d = await ctx.db.get(pageId);
    if (!d) return { status: "ok" as const };
    await editBoard(ctx, d.boardId);
    const uid = await getAuthUserId(ctx);
    if (heldByOther(d, uid!)) return { status: "locked" as const, by: d.lockedName ?? "Someone" };
    if ((await pagesOf(ctx, d.boardId)).length <= 1) return { status: "last" as const };
    await ctx.db.delete(pageId);
    return { status: "ok" as const };
  },
});

/** Moves a page one place left (-1) or right (+1). */
export const movePage = mutation({
  args: { pageId: v.id("nt_docs"), by: v.union(v.literal(-1), v.literal(1)) },
  handler: async (ctx, { pageId, by }) => {
    const d = await ctx.db.get(pageId);
    if (!d) return;
    await editBoard(ctx, d.boardId);
    const all = await pagesOf(ctx, d.boardId);
    const i = all.findIndex((p) => p._id === pageId),
      j = i + by;
    if (i < 0 || j < 0 || j >= all.length) return;
    [all[i], all[j]] = [all[j], all[i]];
    // rewrite the whole order, which also gives old pages (no order yet) a stable one
    for (let k = 0; k < all.length; k++) if (all[k].order !== k) await ctx.db.patch(all[k]._id, { order: k });
  },
});

/** Takes the editing lock of a page. */
export const lock = mutation({
  args: { pageId: v.id("nt_docs") },
  handler: async (ctx, { pageId }) => {
    const d = await ctx.db.get(pageId);
    if (!d) return { ok: false as const, by: "Someone" };
    await editBoard(ctx, d.boardId);
    const uid = (await getAuthUserId(ctx))!;
    if (heldByOther(d, uid)) return { ok: false as const, by: d.lockedName ?? "Someone" };
    await ctx.db.patch(pageId, { lockedBy: uid, lockedName: await userName(ctx, uid), lockedAt: Date.now() });
    return { ok: true as const };
  },
});

export const unlock = mutation({
  args: { pageId: v.id("nt_docs") },
  handler: async (ctx, { pageId }) => {
    const d = await ctx.db.get(pageId);
    if (d?.lockedBy && d.lockedBy === (await getAuthUserId(ctx)))
      await ctx.db.patch(pageId, { lockedBy: undefined, lockedName: undefined, lockedAt: undefined });
  },
});

/** Replaces the page text. Refused while someone else holds the lock. */
export const save = mutation({
  args: { pageId: v.id("nt_docs"), content: v.string() },
  handler: async (ctx, { pageId, content }) => {
    const d = await ctx.db.get(pageId);
    if (!d) return { status: "gone" as const };
    await editBoard(ctx, d.boardId);
    const uid = (await getAuthUserId(ctx))!;
    if (heldByOther(d, uid)) return { status: "locked" as const, by: d.lockedName ?? "Someone" };
    await ctx.db.patch(pageId, { content, updatedAt: Date.now(), updatedBy: uid });
    return { status: "ok" as const };
  },
});

/** The first page with its text (used by the home-screen widget), or null. */
export const firstPage = query({
  args: { boardId: v.id("boards") },
  handler: async (ctx, { boardId }) =>
    (await viewBoard(ctx, boardId)) ? ((await pagesOf(ctx, boardId))[0] ?? null) : null,
});
