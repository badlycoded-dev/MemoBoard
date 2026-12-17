/** Server switches, set with `npx convex env set NAME value` (or in the dashboard). A flag is on unless it is "false", "0" or "off". */
export const flagOn = (value: string | undefined) =>
  !["false", "0", "off"].includes((value ?? "").trim().toLowerCase());

/** USE_PARTIAL_UPDATE_SYSTEM: on = an edit of an item someone else changed meanwhile is kept as a draft; off = last write wins. */
export const partialUpdates = () => flagOn(process.env.USE_PARTIAL_UPDATE_SYSTEM);

/** CLEANUP_ENABLED: off pauses the daily cleanup. */
export const cleanupEnabled = () => flagOn(process.env.CLEANUP_ENABLED);
