import { beforeEach, describe, expect, it, vi } from "vitest";

const auth = vi.hoisted(() => ({ uid: null as string | null }));
vi.mock("@convex-dev/auth/server", () => ({ getAuthUserId: async () => auth.uid }));

import { LOCK_MS, canEdit, canView, cleanPatch, heldByOther, roleOf } from "./access";

type Board = { _id: string; ownerId: string; access: number };
const board = (access: number): any => ({ _id: "b1", ownerId: "owner", access }) satisfies Board;

/** A fake db whose board_members table holds the given (user → role) pairs. */
const ctxWith = (members: Record<string, string> = {}): any => ({
  db: {
    query: () => ({
      withIndex: (_: string, f: (q: any) => any) => {
        let uid = "";
        f({ eq: () => ({ eq: (_f: string, v: string) => (uid = v) }) });
        return { unique: async () => (members[uid] ? { role: members[uid] } : null) };
      },
    }),
  },
});

beforeEach(() => {
  auth.uid = null;
});

describe("roleOf", () => {
  it("is null for signed-out users and missing boards", async () => {
    expect(await roleOf(ctxWith(), board(2))).toBeNull();
    auth.uid = "u";
    expect(await roleOf(ctxWith(), null)).toBeNull();
  });
  it("is owner for the owner, the member role for members, null for others", async () => {
    auth.uid = "owner";
    expect(await roleOf(ctxWith(), board(2))).toBe("owner");
    auth.uid = "m";
    expect(await roleOf(ctxWith({ m: "editor" }), board(2))).toBe("editor");
    auth.uid = "x";
    expect(await roleOf(ctxWith({ m: "editor" }), board(2))).toBeNull();
  });
});

describe("canView / canEdit", () => {
  it("private boards: only members view", async () => {
    auth.uid = "x";
    expect(await canView(ctxWith(), board(2))).toBe(false);
    auth.uid = "v";
    expect(await canView(ctxWith({ v: "viewer" }), board(2))).toBe(true);
  });
  it("link-shared and public boards: everyone views, nobody but editors edits", async () => {
    auth.uid = "x";
    for (const access of [3, 4]) {
      expect(await canView(ctxWith(), board(access))).toBe(true);
      expect(await canEdit(ctxWith(), board(access))).toBe(false);
    }
  });
  it("owners and editors edit, viewers don't", async () => {
    auth.uid = "owner";
    expect(await canEdit(ctxWith(), board(2))).toBe(true);
    auth.uid = "e";
    expect(await canEdit(ctxWith({ e: "editor" }), board(2))).toBe(true);
    auth.uid = "v";
    expect(await canEdit(ctxWith({ v: "viewer" }), board(2))).toBe(false);
  });
  it("suspended boards are read-only even for the owner", async () => {
    auth.uid = "owner";
    expect(await canEdit(ctxWith(), board(1))).toBe(false);
  });
});

describe("heldByOther", () => {
  const now = Date.now();
  it("is true only for a fresh lock of someone else", () => {
    expect(heldByOther({ lockedBy: "a", lockedAt: now }, "b")).toBe(true);
    expect(heldByOther({ lockedBy: "a", lockedAt: now }, "a")).toBe(false);
    expect(heldByOther({}, "b")).toBe(false);
    expect(heldByOther({ lockedBy: "a", lockedAt: now - LOCK_MS - 1 }, "b")).toBe(false);
  });
});

describe("cleanPatch", () => {
  it("drops undefined keys and turns null into undefined (clears the field)", () => {
    const p = cleanPatch({ a: 1, b: undefined, c: null, d: 0 });
    expect(Object.keys(p).sort()).toEqual(["a", "c", "d"]);
    expect(p.c).toBeUndefined();
    expect(p.d).toBe(0);
  });
});
