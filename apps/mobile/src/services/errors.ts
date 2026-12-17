import { ConvexError } from "convex/values";

/** Text to show for a failed call: the server's own message when it is a deliberate one (limits), else `fallback`. */
export const errorText = (e: unknown, fallback: string) =>
  e instanceof ConvexError && typeof e.data === "string" ? e.data : fallback;
