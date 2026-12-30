import { describe, expect, it } from "vitest";
import { decodeId, encodeId } from "./idEncoder";

describe("encodeId", () => {
  it("produces the same tokens as today, so shared links keep working", () => {
    expect(encodeId(1)).toBe("qf36cek");
    expect(encodeId(42)).toBe("qf36d1j");
    expect(encodeId(12345)).toBe("qf39ies");
    expect(encodeId("42")).toBe("qf36d1j");
  });

  it("returns an empty or raw string for missing or non-positive ids", () => {
    expect(encodeId(undefined)).toBe("");
    expect(encodeId(null)).toBe("");
    expect(encodeId(0)).toBe("");
    expect(encodeId(-5)).toBe("-5");
    expect(encodeId("abc")).toBe("abc");
  });
});

describe("decodeId", () => {
  it("round-trips encoded ids", () => {
    for (const id of [1, 7, 42, 999, 12345, 2147483]) {
      expect(decodeId(encodeId(id))).toBe(id);
    }
  });

  it("accepts plain numeric legacy ids", () => {
    expect(decodeId("42")).toBe(42);
    expect(decodeId(42)).toBe(42);
    expect(decodeId(" 17 ")).toBe(17);
  });

  it("rejects tampered or empty tokens", () => {
    expect(decodeId("qf36d1k")).toBeNaN(); // wrong checksum
    expect(decodeId("")).toBeNaN();
    expect(decodeId("   ")).toBeNaN();
    expect(decodeId(undefined)).toBeNaN();
    expect(decodeId(null)).toBeNaN();
  });
});
