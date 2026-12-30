import { describe, expect, it } from "vitest";
import { getImageUrl, getItemName, getLocation, getMaxParticipantsDisplay, getMemberCount } from "./dataHelper";

describe("getMaxParticipantsDisplay (FLOC-2599)", () => {
  it("shows the limit or Unlimited exactly as before when nothing is hidden", () => {
    expect(getMaxParticipantsDisplay({ max_size: 25 }, undefined)).toBe(25);
    expect(getMaxParticipantsDisplay({ max_size: 25, show_max_size: true }, undefined)).toBe(25);
    expect(getMaxParticipantsDisplay(undefined, { max_size: "40" })).toBe("40");
    expect(getMaxParticipantsDisplay({ max_participants: 10, max_size: 25 }, undefined)).toBe(10);
    expect(getMaxParticipantsDisplay({ max_size: 999999 }, undefined)).toBe("Unlimited");
    expect(getMaxParticipantsDisplay({ max_size: null }, undefined)).toBe("Unlimited");
    expect(getMaxParticipantsDisplay({}, {})).toBe("Unlimited");
    expect(getMaxParticipantsDisplay({ max_participants: "Open to all" }, undefined)).toBe("Unlimited");
  });

  it("hides the card when the organiser turned the limit off", () => {
    expect(getMaxParticipantsDisplay({ max_size: null, show_max_size: false }, undefined)).toBeNull();
    expect(getMaxParticipantsDisplay(undefined, { max_size: null, show_max_size: false })).toBeNull();
    expect(getMaxParticipantsDisplay({ max_size: 25, show_max_size: false }, undefined)).toBeNull();
  });
});

describe("getMemberCount", () => {
  it("reads the first usable numeric field, including numeric strings", () => {
    expect(getMemberCount({ participants_count: 5, members_count: 9 })).toBe(5);
    expect(getMemberCount({ members_count: "12" })).toBe(12);
    expect(getMemberCount({ participants_count: null, total_members: 3 })).toBe(3);
  });

  it("skips negative or non-numeric values", () => {
    expect(getMemberCount({ participants_count: -1, member_count: 4 })).toBe(4);
    expect(getMemberCount({ participants_count: "n/a", users_count: 2 })).toBe(2);
  });

  it("falls back to the length of a member array", () => {
    expect(getMemberCount({ members: [{}, {}, {}] })).toBe(3);
  });

  it("returns 0 when nothing is available", () => {
    expect(getMemberCount({})).toBe(0);
    expect(getMemberCount(null)).toBe(0);
    expect(getMemberCount(undefined)).toBe(0);
  });
});

describe("getLocation", () => {
  it("uses the first non-empty location field in priority order", () => {
    expect(getLocation({ location: "Pune", city: "Mumbai" })).toBe("Pune");
    expect(getLocation({ location: "", campaign_location: "Goa" })).toBe("Goa");
    expect(getLocation({ address: "MG Road" })).toBe("MG Road");
  });

  it("returns the fallback when no location is present", () => {
    expect(getLocation({})).toBe("Location N/A");
    expect(getLocation(null, "Unknown")).toBe("Unknown");
  });
});

describe("getItemName", () => {
  it("uses the first non-empty name field in priority order", () => {
    expect(getItemName({ name: "Riders", title: "Other" })).toBe("Riders");
    expect(getItemName({ activity_name: "Trek" })).toBe("Trek");
    expect(getItemName({ flock_name: "Book Club" })).toBe("Book Club");
  });

  it("returns the fallback when no name is present", () => {
    expect(getItemName({})).toBe("Community Item");
    expect(getItemName(undefined, "Untitled")).toBe("Untitled");
  });
});

describe("getImageUrl", () => {
  const toS3 = (key: string) => `https://cdn.example.test/${key}`;

  it("returns absolute URLs unchanged", () => {
    expect(getImageUrl({ image: "https://img.example.test/a.png" }, toS3)).toBe(
      "https://img.example.test/a.png",
    );
    expect(getImageUrl({ banner: "http://img.example.test/b.png" })).toBe(
      "http://img.example.test/b.png",
    );
  });

  it("turns an S3 key into a URL using the given resolver", () => {
    expect(getImageUrl({ cover_image_s3key: "covers/1.png" }, toS3)).toBe(
      "https://cdn.example.test/covers/1.png",
    );
    expect(getImageUrl({ cover_image: ["first.png", "second.png"] }, toS3)).toBe(
      "https://cdn.example.test/first.png",
    );
  });

  it("prefers last_cover_image over other image fields", () => {
    expect(getImageUrl({ last_cover_image: "last.png", image: "other.png" }, toS3)).toBe(
      "https://cdn.example.test/last.png",
    );
  });

  it("returns undefined when there is no image or no resolver for a key", () => {
    expect(getImageUrl({}, toS3)).toBeUndefined();
    expect(getImageUrl(null, toS3)).toBeUndefined();
    expect(getImageUrl({ s3_key: "covers/1.png" })).toBeUndefined();
  });
});
