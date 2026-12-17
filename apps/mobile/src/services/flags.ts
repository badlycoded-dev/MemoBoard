/**
 * Partial updates (EXPO_PUBLIC_USE_PARTIAL_UPDATE_SYSTEM, default on): an edit of a whiteboard item that someone else
 * changed in the meantime is kept as a draft. Off = last write wins, no drafts. Set the same value for the backend with
 * `npx convex env set USE_PARTIAL_UPDATE_SYSTEM false`; the backend decides, this flag only stops the app from sending
 * the version it saw.
 */
export const PARTIAL_UPDATES = !["false", "0", "off"].includes(
  (process.env.EXPO_PUBLIC_USE_PARTIAL_UPDATE_SYSTEM ?? "").trim().toLowerCase(),
);
