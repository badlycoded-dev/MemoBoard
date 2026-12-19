/** Database schema. Board kinds: whiteboard (wb_*), task (tk_*), note (nt_docs); shared: boards, members, invites, presence. */
import { defineSchema, defineTable } from "convex/server";
import { v } from "convex/values";
import { authTables } from "@convex-dev/auth/server";
export default defineSchema({
  ...authTables,
  boards: defineTable({
    publicId: v.string(),
    type: v.union(v.literal("task"), v.literal("whiteboard"), v.literal("note")),
    name: v.string(),
    ownerId: v.string(),
    mode: v.optional(v.union(v.literal("progress"), v.literal("multi"))),
    style: v.optional(v.string()),
    showTrash: v.optional(v.boolean()),
    access: v.number(), // 0 admin,1 suspended,2 private,3 link,4 public
    createdAt: v.number(),
    // A whiteboard attached to a task board: same people, same access (see access.ts), hidden from the dashboard.
    parentId: v.optional(v.id("boards")),
  })
    .index("by_public", ["publicId"])
    .index("by_owner", ["ownerId"])
    .index("by_parent", ["parentId"]),
  tk_columns: defineTable({
    boardId: v.id("boards"),
    name: v.string(),
    order: v.number(),
    kind: v.string(), // todo | doing | done | custom
    color: v.optional(v.string()),
  }).index("by_board", ["boardId"]),
  tk_items: defineTable({
    boardId: v.id("boards"),
    columnId: v.id("tk_columns"),
    title: v.string(),
    description: v.optional(v.string()),
    content: v.optional(v.string()),
    importance: v.number(), // 0 low, 1 normal, 2 high, 3 critical
    status: v.string(), // open | claimed | done | trashed
    prevStatus: v.optional(v.string()),
    createdBy: v.string(),
    claimedBy: v.optional(v.string()),
    createdAt: v.number(),
    updatedAt: v.number(),
    completedAt: v.optional(v.number()),
    lockedBy: v.optional(v.string()),
    lockedName: v.optional(v.string()),
    lockedAt: v.optional(v.number()),
    color: v.optional(v.string()),
    border: v.optional(v.number()),
    tint: v.optional(v.boolean()),
  })
    .index("by_board", ["boardId"])
    .index("by_column", ["columnId"]),
  tk_logs: defineTable({
    boardId: v.id("boards"),
    taskId: v.id("tk_items"),
    by: v.string(),
    action: v.string(),
    info: v.optional(v.string()),
    at: v.number(),
  })
    .index("by_task", ["taskId"])
    .index("by_board", ["boardId"]),
  wb_strokes: defineTable({
    boardId: v.id("boards"),
    userId: v.string(),
    tool: v.optional(v.string()), // "pen" | "wood"
    color: v.string(),
    width: v.number(),
    points: v.array(v.number()),
    createdAt: v.number(),
  })
    .index("by_board", ["boardId"])
    .index("by_board_user", ["boardId", "userId"]),
  wb_objects: defineTable({
    boardId: v.id("boards"),
    kind: v.string(), // rect|round|ellipse|triangle|arrow|arrowThick
    x: v.number(),
    y: v.number(),
    w: v.number(),
    h: v.number(), // arrows: start + delta
    style: v.object({
      stroke: v.string(),
      fill: v.string(),
      sw: v.number(),
      fs: v.number(),
      bold: v.boolean(),
      tc: v.string(),
      r: v.optional(v.number()),
      dash: v.optional(v.string()),
    }),
    text: v.optional(v.string()),
    code: v.optional(v.string()),
    hidden: v.optional(v.boolean()),
    showContent: v.optional(v.boolean()),
    url: v.optional(v.string()),
    rot: v.optional(v.number()),
    flipX: v.optional(v.boolean()),
    flipY: v.optional(v.boolean()),
    fromId: v.optional(v.string()),
    toId: v.optional(v.string()), // arrow links
    taskId: v.optional(v.id("tk_items")), // kind "task": a link to a task of the attached task board
    file: v.optional(v.object({ storageId: v.id("_storage"), name: v.string() })),
    updatedAt: v.optional(v.number()), // server clock; used to detect conflicting edits
    lockedBy: v.optional(v.string()),
    lockedName: v.optional(v.string()),
    lockedAt: v.optional(v.number()),
  }).index("by_board", ["boardId"]),
  board_members: defineTable({
    boardId: v.id("boards"),
    userId: v.string(),
    role: v.union(v.literal("editor"), v.literal("viewer")),
    joinedAt: v.number(),
  })
    .index("by_board", ["boardId"])
    .index("by_user", ["userId"])
    .index("by_board_user", ["boardId", "userId"]),
  invite_links: defineTable({
    boardId: v.id("boards"),
    role: v.union(v.literal("editor"), v.literal("viewer")),
    tokenHash: v.string(),
    createdBy: v.string(),
    expiresAt: v.optional(v.number()),
    maxUses: v.optional(v.number()),
    uses: v.number(),
    revoked: v.boolean(),
    createdAt: v.number(),
  })
    .index("by_board", ["boardId"])
    .index("by_token", ["tokenHash"]),
  board_invites: defineTable({
    // invitations sent to a specific user; they accept or decline
    boardId: v.id("boards"),
    toUserId: v.string(),
    role: v.union(v.literal("editor"), v.literal("viewer")),
    invitedBy: v.string(),
    createdAt: v.number(),
  })
    .index("by_user", ["toUserId"])
    .index("by_board", ["boardId"]),
  presence: defineTable({
    boardId: v.id("boards"),
    userId: v.string(),
    name: v.string(),
    image: v.optional(v.string()),
    editing: v.optional(v.string()),
    seenAt: v.number(),
  })
    .index("by_board", ["boardId"])
    .index("by_board_user", ["boardId", "userId"])
    .index("by_seen", ["seenAt"]),
  nt_docs: defineTable({
    // a page of a notebook (a note board holds one or more pages; old boards have one page without a title)
    boardId: v.id("boards"),
    title: v.optional(v.string()),
    order: v.optional(v.number()),
    content: v.string(),
    updatedAt: v.number(),
    updatedBy: v.optional(v.string()),
    lockedBy: v.optional(v.string()),
    lockedName: v.optional(v.string()),
    lockedAt: v.optional(v.number()),
  }).index("by_board", ["boardId"]),
  files: defineTable({
    // an uploaded file and who it counts against (see files.ts)
    storageId: v.id("_storage"),
    userId: v.string(),
    boardId: v.optional(v.id("boards")),
    size: v.number(),
    createdAt: v.number(),
  })
    .index("by_user", ["userId"])
    .index("by_board", ["boardId"])
    .index("by_storage", ["storageId"]),
  board_counts: defineTable({
    // how many objects / tasks a board holds (for limits); see counts.ts
    boardId: v.id("boards"),
    objects: v.optional(v.number()),
    tasks: v.optional(v.number()),
  }).index("by_board", ["boardId"]),
  wb_drafts: defineTable({
    // edits that lost a conflict; max 5 per whiteboard
    boardId: v.id("boards"),
    userId: v.string(),
    objectId: v.id("wb_objects"),
    patch: v.string(),
    baseUpdatedAt: v.optional(v.number()),
    createdAt: v.number(),
  })
    .index("by_board", ["boardId"])
    .index("by_created", ["createdAt"]),
});
