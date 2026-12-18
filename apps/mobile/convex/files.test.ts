import { describe, expect, it } from "vitest";
import { fitsQuota } from "./files";

describe("fitsQuota", () => {
  it("accepts a file that fits exactly and refuses one byte more", () => {
    expect(fitsQuota(90, 10, 100)).toBe(true);
    expect(fitsQuota(90, 11, 100)).toBe(false);
  });
  it("counts what is already stored", () => {
    expect(fitsQuota(0, 100, 100)).toBe(true);
    expect(fitsQuota(100, 1, 100)).toBe(false);
  });
});
