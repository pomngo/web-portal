// FLOC-2680: the upcoming / past split used by the Discovery pages.
import { describe, expect, it } from "vitest";
import {
  PAST_ACTIVITY_WINDOW_DAYS,
  formatActivityTiming,
  formatTookPlaceOn,
  hasActivityEnded,
  isRecentPastActivity,
  isUpcomingActivity,
  pastActivities,
  upcomingActivities,
  withWhen,
} from "./activityTime";

// 17 Dec 2026, 18:00 India time.
const now = new Date("2026-12-17T18:00:00+05:30");
const hours = (h: number) => new Date(now.getTime() + h * 3600 * 1000).toISOString();

describe("upcoming or past", () => {
  it("an activity happening today and not finished is upcoming", () => {
    const a = { start_date_time: hours(-1), end_date_time: hours(1) };
    expect(isUpcomingActivity(a, now)).toBe(true);
    expect(isRecentPastActivity(a, now)).toBe(false);
  });

  it("an activity that ended earlier today is past", () => {
    const a = { start_date_time: hours(-10), end_date_time: hours(-8) };
    expect(isUpcomingActivity(a, now)).toBe(false);
    expect(isRecentPastActivity(a, now)).toBe(true);
  });

  it("with no end time it stays upcoming for its whole start day, in India time", () => {
    expect(isUpcomingActivity({ start_date_time: "2026-12-17T07:00:00+05:30" }, now)).toBe(true);
    // 00:30 IST on 17 Dec is still 16 Dec in UTC.
    expect(isUpcomingActivity({ start_date_time: "2026-12-17T00:30:00+05:30" }, now)).toBe(true);
    const yesterday = { start_date_time: "2026-12-16T23:00:00+05:30" };
    expect(isUpcomingActivity(yesterday, now)).toBe(false);
    expect(isRecentPastActivity(yesterday, now)).toBe(true);
  });

  it("the India day is used even just after midnight India time", () => {
    const justAfterMidnight = new Date("2026-12-18T00:10:00+05:30"); // 17 Dec 18:40 UTC
    expect(isUpcomingActivity({ start_date_time: "2026-12-17T20:00:00+05:30" }, justAfterMidnight)).toBe(false);
    expect(isUpcomingActivity({ start_date_time: "2026-12-18T09:00:00+05:30" }, justAfterMidnight)).toBe(true);
  });

  it("the dates seen on dev (25 Nov and 2 Dec, seen on 17 Dec) are past, not upcoming", () => {
    const list = [
      { id: 1, start_date_time: "2026-11-25T07:00:00+05:30" },
      { id: 2, start_date_time: "2026-12-02T07:00:00+05:30", end_date_time: "2026-12-02T09:00:00+05:30" },
      { id: 3, start_date_time: "2026-12-20T07:00:00+05:30" },
    ];
    expect(upcomingActivities(list, now).map((a) => a.id)).toEqual([3]);
    expect(pastActivities(list, now).map((a) => a.id)).toEqual([1, 2]);
  });

  it("a long activity that started before today and ends later is upcoming", () => {
    expect(isUpcomingActivity({ start_date_time: hours(-72), end_date_time: hours(48) }, now)).toBe(true);
  });

  it("past only goes back the window", () => {
    const day = 24;
    expect(isRecentPastActivity({ start_date_time: hours(-(PAST_ACTIVITY_WINDOW_DAYS - 1) * day) }, now)).toBe(true);
    expect(isRecentPastActivity({ start_date_time: hours(-(PAST_ACTIVITY_WINDOW_DAYS + 1) * day) }, now)).toBe(false);
    expect(isRecentPastActivity({ end_date_time: hours(-(PAST_ACTIVITY_WINDOW_DAYS + 1) * day) }, now)).toBe(false);
  });

  it("an activity without any date is in neither list", () => {
    expect(isUpcomingActivity({}, now)).toBe(false);
    expect(isRecentPastActivity({}, now)).toBe(false);
    expect(isUpcomingActivity({ start_date_time: "not a date" }, now)).toBe(false);
  });

  it("an empty or all-upcoming list gives an empty past list (the section is hidden)", () => {
    expect(pastActivities([], now)).toEqual([]);
    expect(pastActivities([{ start_date_time: hours(5) }], now)).toEqual([]);
  });

  it("keeps the order the API sent", () => {
    const list = [
      { id: "b", start_date_time: hours(30) },
      { id: "a", start_date_time: hours(2) },
    ];
    expect(upcomingActivities(list, now).map((a) => a.id)).toEqual(["b", "a"]);
  });
});

describe("labels and query", () => {
  it("says when a past activity took place, as the India date", () => {
    expect(formatTookPlaceOn({ start_date_time: "2026-12-02T07:00:00+05:30" })).toBe("Took place on 2 Dec 2026");
    // 1 Sep 00:30 IST is 31 Aug in UTC.
    expect(formatTookPlaceOn({ start_date_time: "2026-09-01T00:30:00+05:30" })).toBe("Took place on 1 Sep 2026");
    expect(formatTookPlaceOn({})).toBeNull();
  });

  it("gives the range of an activity over several days (FLOC-2680)", () => {
    expect(formatTookPlaceOn({ start_date_time: "2026-12-02T07:00:00+05:30", end_date_time: "2026-12-04T18:00:00+05:30" })).toBe(
      "Took place from 2 Dec to 4 Dec 2026"
    );
    expect(formatTookPlaceOn({ start_date_time: "2026-12-30T07:00:00+05:30", end_date_time: "2027-01-02T18:00:00+05:30" })).toBe(
      "Took place from 30 Dec 2026 to 2 Jan 2027"
    );
    expect(formatTookPlaceOn({ start_date_time: "2026-12-02T07:00:00+05:30", end_date: "2026-12-03" })).toBe("Took place from 2 Dec to 3 Dec 2026");
    // Same day: unchanged.
    expect(formatTookPlaceOn({ start_date_time: "2026-12-02T07:00:00+05:30", end_date_time: "2026-12-02T10:00:00+05:30" })).toBe("Took place on 2 Dec 2026");
  });

  it("knows when an activity is over, never for one without a date (FLOC-2680)", () => {
    expect(hasActivityEnded({ start_date_time: hours(-30), end_date_time: hours(-2) }, now)).toBe(true);
    expect(hasActivityEnded({ start_date_time: hours(-30), end_date_time: hours(2) }, now)).toBe(false);
    expect(hasActivityEnded({ start_date_time: hours(-48), end_date: "2026-12-17" }, now)).toBe(false);
    expect(hasActivityEnded({ start_date_time: hours(-48), end_date: "2026-12-16" }, now)).toBe(true);
    expect(hasActivityEnded({ start_date_time: hours(-2) }, now)).toBe(false);
    expect(hasActivityEnded({ start_date_time: hours(-48) }, now)).toBe(true);
    expect(hasActivityEnded({}, now)).toBe(false);
  });

  it("adds when to a query string", () => {
    expect(withWhen("", "upcoming")).toBe("?when=upcoming");
    expect(withWhen("?location=pune&interest=fitness", "past")).toBe("?location=pune&interest=fitness&when=past");
    expect(withWhen("location=pune", "upcoming")).toBe("?location=pune&when=upcoming");
  });
});

// Times without an offset are read in the visitor's own time zone, as the page shows them, so these hold anywhere.
describe("activity timing on the detail page (FLOC-2680)", () => {
  it("shows the start, not the end, of an activity over two days, with both days (activity 21768)", () => {
    const a = { start_date_time: "2026-12-02T08:00:00", end_date_time: "2026-12-03T08:00:00" };
    expect(formatActivityTiming(a, "long")).toBe("Wed 2 Dec, 8:00 AM to Thu 3 Dec 2026, 8:00 AM");
    expect(formatActivityTiming(a, "short")).toBe("2 Dec, 8:00 AM to 3 Dec, 8:00 AM");
  });

  it("an activity on one day shows its day once, from start to end time", () => {
    const a = { start_date_time: "2026-12-02T08:00:00", end_date_time: "2026-12-02T10:30:00" };
    expect(formatActivityTiming(a, "long")).toBe("Wed 2 Dec 2026, 8:00 AM to 10:30 AM");
    expect(formatActivityTiming(a, "short")).toBe("2 Dec, 8:00 AM to 10:30 AM");
  });

  it("over a new year, both years are shown", () => {
    const a = { start_date_time: "2026-12-31T20:00:00", end_date_time: "2027-01-01T02:00:00" };
    expect(formatActivityTiming(a, "long")).toBe("Thu 31 Dec 2026, 8:00 PM to Fri 1 Jan 2027, 2:00 AM");
  });

  it("the day reads as a weekday, day, month and year (no more \"3 Thu, Dec 2026\")", () => {
    expect(formatActivityTiming({ start_date_time: "2026-12-03T08:00:00" }, "long")).toBe("Thu 3 Dec 2026, 8:00 AM");
    expect(formatActivityTiming({ start_date: "2026-12-03" }, "long")).toBe("Thu 3 Dec 2026");
  });

  it("without a start it shows the end as before, and nothing when there is neither", () => {
    expect(formatActivityTiming({ end_date_time: "2026-12-03T08:00:00" }, "long")).toBe("Thu 3 Dec 2026, 8:00 AM");
    expect(formatActivityTiming({ end_date_time: "2026-12-03T08:00:00" }, "short")).toBe("3 Dec, 8:00 AM");
    expect(formatActivityTiming({}, "long")).toBeNull();
    expect(formatActivityTiming({ start_date_time: "not a date" }, "short")).toBeNull();
  });

  it("an end at or before the start shows only the start", () => {
    const a = { start_date_time: "2026-12-02T08:00:00", end_date_time: "2026-12-02T08:00:00" };
    expect(formatActivityTiming(a, "short")).toBe("2 Dec, 8:00 AM");
  });
});
