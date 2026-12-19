/** Access rules shared by every module: roles (owner/editor/viewer), who can view/edit a board, editing locks, patch cleaning. */
import { QueryCtx, MutationCtx } from "./_generated/server";
import { Doc, Id } from "./_generated/dataModel";
import { getAuthUserId } from "@convex-dev/auth/server";

type Ctx = QueryCtx | MutationCtx;
// boards.access: 0 admin, 1 suspended, 2 private, 3 link, 4 public

export type Role = "owner" | "editor" | "viewer";
/** The board whose people and access rules apply: the parent for an attached whiteboard, else the board itself. */
const ruler = async (ctx: Ctx, b: Doc<"boards">) => (b.parentId ? ((await ctx.db.get(b.parentId)) ?? b) : b);
export async function roleOf(ctx: Ctx, board: Doc<"boards"> | null): Promise<Role | null> {
  const uid = await getAuthUserId(ctx);
  if (!board || !uid) return null;
  const b = await ruler(ctx, board);
  if (b.ownerId === uid) return "owner";
  const m = await ctx.db
    .query("board_members")
    .withIndex("by_board_user", (q) => q.eq("boardId", b._id).eq("userId", uid))
    .unique();
  return m?.role ?? null;
}
/** Owner or member always; everyone else only when the board is link-shared or public. */
export async function canView(ctx: Ctx, b: Doc<"boards"> | null): Promise<boolean> {
  return !!b && ((await roleOf(ctx, b)) !== null || (await ruler(ctx, b)).access >= 3);
}
/** Owner or editor. Viewers and non-members are read-only; suspended boards are read-only for all. */
export async function canEdit(ctx: Ctx, b: Doc<"boards"> | null): Promise<boolean> {
  if (!b || (await ruler(ctx, b)).access === 1) return false;
  const r = await roleOf(ctx, b);
  return r === "owner" || r === "editor";
}
export const LOCK_MS = 45_000; // a lock not refreshed for this long is considered abandoned
export const heldByOther = (o: { lockedBy?: string; lockedAt?: number }, uid: string) =>
  !!o.lockedBy && o.lockedBy !== uid && Date.now() - (o.lockedAt ?? 0) < LOCK_MS;
/** The `users` row for an id stored as a plain string (null if it is not a user id). */
export async function userOf(ctx: Ctx, id: string) {
  const uid = ctx.db.normalizeId("users", id);
  return uid ? ctx.db.get(uid) : null;
}
export async function userName(ctx: Ctx, uid: string): Promise<string> {
  const u = await userOf(ctx, uid);
  return u?.name ?? u?.email ?? "Someone";
}
export async function viewBoard(ctx: Ctx, id: Id<"boards">) {
  const b = await ctx.db.get(id);
  return (await canView(ctx, b)) ? b : null;
}
export async function editBoard(ctx: MutationCtx, id: Id<"boards">) {
  const b = await ctx.db.get(id);
  if (!b || !(await canEdit(ctx, b))) throw new Error("Not allowed");
  return b;
}
export const noPage = { page: [], isDone: true, continueCursor: "" };
/** Maps null (cleared) to undefined and drops undefined keys, for ctx.db.patch. */
export const cleanPatch = (p: Record<string, any>) => {
  const o: Record<string, any> = {};
  for (const [k, val] of Object.entries(p)) if (val !== undefined) o[k] = val === null ? undefined : val;
  return o;
};
