/** Daily housekeeping: removes presence rows nobody refreshed and conflict drafts nobody resolved. */
import { internalMutation } from "./_generated/server";
import { internal } from "./_generated/api";
import { cleanupEnabled } from "./flags";

const DAY = 24 * 60 * 60 * 1000;
export const PRESENCE_MAX_AGE = DAY; // someone not seen for a day is gone
export const DRAFT_MAX_AGE = 30 * DAY; // unresolved drafts are dropped after a month
const BATCH = 200;

export const run = internalMutation({
  args: {},
  handler: async (ctx) => {
    // Switch: set CLEANUP_ENABLED=false in the Convex dashboard (Settings → Environment Variables) to pause it.
    if (!cleanupEnabled()) return;
    const now = Date.now();
    const presence = await ctx.db
      .query("presence")
      .withIndex("by_seen", (q) => q.lt("seenAt", now - PRESENCE_MAX_AGE))
      .take(BATCH);
    for (const p of presence) await ctx.db.delete(p._id);
    const drafts = await ctx.db
      .query("wb_drafts")
      .withIndex("by_created", (q) => q.lt("createdAt", now - DRAFT_MAX_AGE))
      .take(BATCH);
    for (const d of drafts) await ctx.db.delete(d._id);
    // more left? continue right away in a new mutation
    if (presence.length === BATCH || drafts.length === BATCH)
      await ctx.scheduler.runAfter(0, internal.cleanup.run, {});
  },
});
