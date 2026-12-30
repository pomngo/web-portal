import { describe, expect, it } from "vitest";
import { normalizeLocationSlug } from "./locationNormalizer";

describe("normalizeLocationSlug", () => {
  it("turns a hyphenated slug into query, display name and canonical slug", () => {
    expect(normalizeLocationSlug("navi-mumbai")).toEqual({
      raw: "navi-mumbai",
      query: "navi mumbai",
      displayName: "Navi Mumbai",
      canonicalSlug: "navi-mumbai",
      isValid: true,
    });
  });

  it("decodes URL encoding and normalises case and separators", () => {
    const result = normalizeLocationSlug("NEW%20delhi__west");
    expect(result.query).toBe("NEW delhi west");
    expect(result.displayName).toBe("New Delhi West");
    expect(result.canonicalSlug).toBe("new-delhi-west");
    expect(result.isValid).toBe(true);
  });

  it("strips unsafe characters", () => {
    const result = normalizeLocationSlug("<pune>");
    expect(result.query).toBe("pune");
    expect(result.displayName).toBe("Pune");
  });

  it("keeps going when the slug is not valid URL encoding", () => {
    expect(normalizeLocationSlug("goa%").displayName).toBe("Goa%");
  });

  it("marks empty, unsafe-only or overly long input as invalid", () => {
    expect(normalizeLocationSlug(undefined).isValid).toBe(false);
    expect(normalizeLocationSlug("").isValid).toBe(false);
    expect(normalizeLocationSlug("<>{}").isValid).toBe(false);
    expect(normalizeLocationSlug("a".repeat(101)).isValid).toBe(false);
  });
});
