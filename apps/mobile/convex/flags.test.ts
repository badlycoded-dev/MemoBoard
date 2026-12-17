import { describe, expect, it } from "vitest";
import { flagOn } from "./flags";

describe("flagOn", () => {
  it("is on when unset, empty or any value except false / 0 / off", () => {
    for (const v of [undefined, "", "true", "1", "yes"]) expect(flagOn(v)).toBe(true);
  });
  it("is off for false, 0 and off in any case, with spaces", () => {
    for (const v of ["false", "FALSE", " 0 ", "off", "Off"]) expect(flagOn(v)).toBe(false);
  });
});
