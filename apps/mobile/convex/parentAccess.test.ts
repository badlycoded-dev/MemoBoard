import { beforeEach, describe, expect, it, vi } from "vitest";

const auth = vi.hoisted(() => ({ uid: null as string | null }));
vi.mock("@convex-dev/auth/server", () => ({ getAuthUserId: async () => auth.uid }));

import { canEdit, canView, roleOf } from "./access";

/** A task board ("p1", link-shared or private) and the whiteboard attached to it ("w1"); members belong to the task board. */
const setup = (parentAccess: number, members: Record<string, string> = {}) => {
  const parent: any = { _id: "p1", ownerId: "owner", access: parentAccess };
  const child: any = { _id: "w1", ownerId: "owner", access: 2, parentId: "p1" };
  const ctx: any = {
    db: {
      get: async (id: string) => (id === "p1" ? parent : id === "w1" ? child : null),
      query: () => ({
        withIndex: (_: string, f: (q: any) => any) => {
          let boardId = "",
            uid = "";
          f({ eq: (_a: string, b: string) => ((boardId = b), { eq: (_c: string, u: string) => (uid = u) }) });
          return { unique: async () => (boardId === "p1" && members[uid] ? { role: members[uid] } : null) };
        },
      }),
    },
  };
  return { ctx, child };
};

beforeEach(() => {
  auth.uid = null;
});

describe("a whiteboard attached to a task board follows the task board's people and access", () => {
  it("members of the task board have the same role on the whiteboard", async () => {
    const { ctx, child } = setup(2, { ed: "editor", vw: "viewer" });
    auth.uid = "ed";
    expect(await roleOf(ctx, child)).toBe("editor");
    expect(await canEdit(ctx, child)).toBe(true);
    auth.uid = "vw";
    expect(await canView(ctx, child)).toBe(true);
    expect(await canEdit(ctx, child)).toBe(false);
    auth.uid = "owner";
    expect(await roleOf(ctx, child)).toBe("owner");
  });
  it("strangers cannot open it while the task board is private, but can read it when the task board is link-shared", async () => {
    auth.uid = "stranger";
    expect(await canView(setup(2).ctx, setup(2).child)).toBe(false);
    const open = setup(3);
    expect(await canView(open.ctx, open.child)).toBe(true);
    expect(await canEdit(open.ctx, open.child)).toBe(false);
  });
  it("nobody edits it while the task board is suspended", async () => {
    const { ctx, child } = setup(1, { ed: "editor" });
    auth.uid = "owner";
    expect(await canEdit(ctx, child)).toBe(false);
    auth.uid = "ed";
    expect(await canEdit(ctx, child)).toBe(false);
  });
});
