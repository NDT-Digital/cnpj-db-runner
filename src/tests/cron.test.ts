import { describe, expect, it } from "vitest";
import { validateCronExpression } from "../scheduler/cron.js";

describe("cron validation", () => {
  it("accepts the default schedule expression", () => {
    expect(validateCronExpression("0 3,9,15,21 * * *")).toBe(true);
  });

  it("rejects invalid expressions", () => {
    expect(validateCronExpression("invalid cron")).toBe(false);
  });
});
