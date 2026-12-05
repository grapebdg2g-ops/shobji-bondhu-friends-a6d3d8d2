import { describe, expect, test } from "bun:test";
import { sanitize, sanitizeOptional } from "./sanitize";

describe("sanitize (no DOM)", () => {
  test("keeps plain text characters instead of HTML entities", () => {
    expect(sanitize("  দাম <৫০ টাকা & বেশি > আগের  ")).toBe("দাম <৫০ টাকা & বেশি > আগের");
  });
  test("drops tags", () => {
    expect(sanitize("<b>টমেটো</b> <img src=x onerror=alert(1)>ভালো")).toBe("টমেটো ভালো");
  });
  test("empty results become null for optional fields", () => {
    expect(sanitizeOptional("  <br>  ")).toBeNull();
  });
});
