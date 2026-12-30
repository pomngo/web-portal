// FLOC-2680: split public activities into "upcoming" and "past", the same way the API does for ?when=.
// An activity is upcoming until it ends: its end date/time when it has one, otherwise the end of its start day in
// India time (so one happening today stays upcoming all day). Past means it ended in the last PAST_ACTIVITY_WINDOW_DAYS.
// The API does the real filtering; these helpers are a guard so a card never lands in the wrong section, for example
// while the site is newer than the API.

import dayjs from "dayjs";

export type ActivityWhen = "upcoming" | "past";

// How far back "Past activities" goes. A display window only; the API uses the same number.
export const PAST_ACTIVITY_WINDOW_DAYS = 90;

const IST = "Asia/Kolkata";
const MONTHS = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];

type TimedActivity = {
  start_date_time?: string | null;
  start_date?: string | null;
  activity_date?: string | null;
  date?: string | null;
  end_date_time?: string | null;
  [key: string]: unknown;
};

const toDate = (value?: string | null): Date | null => {
  if (!value) return null;
  const d = new Date(value);
  return Number.isNaN(d.getTime()) ? null : d;
};

// Calendar day (YYYY-MM-DD) of a moment in India time, whatever the visitor's own time zone is.
const istDay = (d: Date) =>
  new Intl.DateTimeFormat("en-CA", { timeZone: IST, year: "numeric", month: "2-digit", day: "2-digit" }).format(d);

export const getActivityStart = (a: TimedActivity): Date | null =>
  toDate(a.start_date_time) || toDate(a.start_date) || toDate(a.activity_date) || toDate(a.date);

const daysBefore = (now: Date, days: number) => new Date(now.getTime() - days * 24 * 60 * 60 * 1000);

export const isUpcomingActivity = (a: TimedActivity, now: Date = new Date()): boolean => {
  const end = toDate(a.end_date_time);
  if (end) return end.getTime() >= now.getTime();
  const start = getActivityStart(a);
  return !!start && istDay(start) >= istDay(now);
};

export const isRecentPastActivity = (
  a: TimedActivity,
  now: Date = new Date(),
  windowDays: number = PAST_ACTIVITY_WINDOW_DAYS
): boolean => {
  const cutoff = daysBefore(now, windowDays);
  const end = toDate(a.end_date_time);
  if (end) return end.getTime() < now.getTime() && end.getTime() >= cutoff.getTime();
  const start = getActivityStart(a);
  if (!start) return false;
  const day = istDay(start);
  return day < istDay(now) && day >= istDay(cutoff);
};

// The lists keep the API's order (soonest first for upcoming, newest first for past, best interest match first when
// an interest is chosen); these only drop cards that are in the wrong section.
export const upcomingActivities = <T extends TimedActivity>(list: T[], now: Date = new Date()): T[] =>
  list.filter((a) => isUpcomingActivity(a, now));

export const pastActivities = <T extends TimedActivity>(
  list: T[],
  now: Date = new Date(),
  windowDays: number = PAST_ACTIVITY_WINDOW_DAYS
): T[] => list.filter((a) => isRecentPastActivity(a, now, windowDays));

// The last day (YYYY-MM-DD, India time) of an activity with a known end: its end time, or its end date.
const endDay = (a: TimedActivity): string | null => {
  const end = toDate(a.end_date_time);
  if (end) return istDay(end);
  const raw = typeof a.end_date === "string" ? a.end_date.slice(0, 10) : "";
  return /^\d{4}-\d{2}-\d{2}$/.test(raw) ? raw : null;
};

const dayLabel = (isoDay: string, withYear: boolean) => {
  const [year, month, day] = isoDay.split("-").map(Number);
  return withYear ? `${day} ${MONTHS[month - 1]} ${year}` : `${day} ${MONTHS[month - 1]}`;
};

// "Took place on 2 Dec 2026", the day in India time. An activity over several days gives its range
// ("Took place from 2 Dec to 4 Dec 2026"), so it never reads as if it ended on its first day.
export const formatTookPlaceOn = (a: TimedActivity): string | null => {
  const start = getActivityStart(a);
  if (!start) return null;
  const first = istDay(start);
  const last = endDay(a);
  if (!last || last <= first) return `Took place on ${dayLabel(first, true)}`;
  const sameYear = first.slice(0, 4) === last.slice(0, 4);
  return `Took place from ${dayLabel(first, !sameYear)} to ${dayLabel(last, true)}`;
};

// True once an activity is over: after its end time, after its end date, or (with no end) after its start day.
// An activity with no date at all is never treated as over.
export const hasActivityEnded = (a: TimedActivity, now: Date = new Date()): boolean => {
  const end = toDate(a.end_date_time);
  if (end) return end.getTime() < now.getTime();
  const last = endDay(a);
  if (last) return last < istDay(now);
  const start = getActivityStart(a);
  return !!start && istDay(start) < istDay(now);
};

// Adds when=upcoming|past to a list query string such as "?location=pune" (or "").
export const withWhen = (queryString: string, when: ActivityWhen): string => {
  const params = new URLSearchParams(queryString.replace(/^[?&]/, ""));
  params.set("when", when);
  return `?${params.toString()}`;
};

// When an activity happens, for its detail page (FLOC-2680): from its start, and up to its end when it has one, in the
// visitor's time like the rest of the page. "long" is the page's main line ("Wed 2 Dec 2026, 8:00 AM to 10:00 AM",
// over several days "Wed 2 Dec, 8:00 AM to Thu 3 Dec 2026, 8:00 AM"); "short" is the Activity Timing card ("2 Dec,
// 8:00 AM to 3 Dec, 8:00 AM"). Without a start it falls back to the end, as before. Null when it has neither.
export const formatActivityTiming = (a: TimedActivity, style: "long" | "short"): string | null => {
  const day = style === "long" ? "ddd D MMM YYYY" : "D MMM";
  const dayNoYear = style === "long" ? "ddd D MMM" : "D MMM";
  const startRaw = a.start_date_time || a.start_date || a.activity_date || a.date;
  const start = startRaw ? dayjs(startRaw) : null;
  const end = a.end_date_time ? dayjs(a.end_date_time) : null;
  const okStart = start && start.isValid() ? start : null;
  const okEnd = end && end.isValid() ? end : null;
  if (!okStart) return okEnd ? okEnd.format(`${day}, h:mm A`) : null;
  const startTime = a.start_date_time ? ", h:mm A" : "";
  if (!okEnd || !okEnd.isAfter(okStart)) return okStart.format(`${day}${startTime}`);
  if (okStart.isSame(okEnd, "day")) return `${okStart.format(`${day}${startTime}`)} to ${okEnd.format("h:mm A")}`;
  const first = okStart.format(`${okStart.isSame(okEnd, "year") ? dayNoYear : day}${startTime}`);
  return `${first} to ${okEnd.format(`${day}, h:mm A`)}`;
};
