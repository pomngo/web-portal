import { describe, expect, it } from "vitest";
import { filterActivity, filterCommunity, matchFilter } from "./filter";

describe("matchFilter", () => {
  it("matches everything when no filter is set", () => {
    expect(matchFilter({ name: "Anything" }, "")).toBe(true);
    expect(matchFilter({ name: "Anything" }, "   ")).toBe(true);
  });

  it("matches an interest through its keyword list", () => {
    expect(matchFilter({ name: "Sunday Morning Trek" }, "Adventure")).toBe(true);
    expect(matchFilter({ description: "A yoga session" }, "wellness")).toBe(true);
    expect(matchFilter({ name: "Coding Night" }, "culinary")).toBe(false);
  });

  it("falls back to the raw filter text for unknown interests", () => {
    expect(matchFilter({ title: "Chess Club" }, "chess")).toBe(true);
    expect(matchFilter({ title: "Chess Club" }, "poker")).toBe(false);
  });
});

describe("filterCommunity", () => {
  const flock = { name: "Pune Riders", location: "Pune, Maharashtra", created_at: "2026-11-02T10:00:00Z" };

  it("keeps a flock when no filters are set", () => {
    expect(filterCommunity(flock, new URLSearchParams())).toBe(true);
  });

  it("filters by location (case-insensitive, partial)", () => {
    expect(filterCommunity(flock, new URLSearchParams("location=pune"))).toBe(true);
    expect(filterCommunity(flock, new URLSearchParams("location=Mumbai"))).toBe(false);
  });

  it("filters by created date", () => {
    expect(filterCommunity(flock, new URLSearchParams("created_date=2026-11-02"))).toBe(true);
    expect(filterCommunity(flock, new URLSearchParams("created_date=2026-11-03"))).toBe(false);
  });

  it("uses the selected interest over the URL interest", () => {
    const params = new URLSearchParams("interest=culinary");
    expect(filterCommunity(flock, params)).toBe(false);
    expect(filterCommunity(flock, params, "adventure")).toBe(true);
  });
});

describe("filterActivity", () => {
  const activity = { title: "Street Food Walk", campaign_location: "Mumbai", created_at: "2026-11-05" };

  it("filters by campaign_location", () => {
    expect(filterActivity(activity, new URLSearchParams("location=mumbai"))).toBe(true);
    expect(filterActivity(activity, new URLSearchParams("location=pune"))).toBe(false);
  });

  it("can ignore the interest filter", () => {
    const params = new URLSearchParams("interest=tech");
    expect(filterActivity(activity, params)).toBe(false);
    expect(filterActivity(activity, params, "", true)).toBe(true);
  });
});
