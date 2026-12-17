import { ConvexError } from "convex/values";
import { describe, expect, it } from "vitest";
import { LIMITS, ensureRoom } from "./limits";

describe("ensureRoom", () => {
  it("passes while the capped query returns fewer rows than the maximum", async () => {
    await expect(ensureRoom(Promise.resolve([1, 2]), 3, "full")).resolves.toBeUndefined();
  });
  it("throws the message as a ConvexError once the maximum is reached", async () => {
    const err = await ensureRoom(Promise.resolve([1, 2, 3]), 3, "full").catch((e) => e);
    expect(err).toBeInstanceOf(ConvexError);
    expect(err.data).toBe("full");
  });
});

describe("LIMITS", () => {
  it("are positive whole numbers", () => {
    for (const n of Object.values(LIMITS)) expect(Number.isInteger(n) && n > 0).toBe(true);
  });
});
