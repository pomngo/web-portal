// FLOC-2680: the full activities list shows upcoming activities by default, with an Upcoming / Past switch.
import { renderToStaticMarkup } from "react-dom/server";
import { MemoryRouter, Route, Routes } from "react-router-dom";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { describe, expect, it } from "vitest";
import AllActivities from "./AllActivities";
import type { ActivityItem } from "../../../../types";

const text = (html: string) =>
  html
    .replace(/<[^>]+>/g, " ")
    .replace(/\s+/g, " ")
    .trim();
const at = (offsetDays: number) => new Date(Date.now() + offsetDays * 24 * 3600 * 1000).toISOString();
const act = (id: number, name: string, start: string): ActivityItem => ({
  id,
  name,
  campaign_location: "Pune",
  start_date_time: start,
});

const render = (url: string, key: string, items: ActivityItem[]) => {
  const client = new QueryClient();
  client.setQueryData(["activities", "infinite", key, 10], { pages: [{ items, page: 1 }], pageParams: [1] });
  return renderToStaticMarkup(
    <QueryClientProvider client={client}>
      <MemoryRouter initialEntries={[url]}>
        <Routes>
          <Route path="/activities/:search_by" element={<AllActivities />} />
        </Routes>
      </MemoryRouter>
    </QueryClientProvider>
  );
};

describe("All activities list", () => {
  it("defaults to upcoming and drops finished activities", () => {
    const html = render("/activities/explore-activities", "?when=upcoming", [
      act(1, "Next week", at(7)),
      act(2, "Old one", at(-5)),
    ]);
    const t = text(html);
    expect(t).toContain("Next week");
    expect(t).not.toContain("Old one");
    expect(html).toMatch(/aria-pressed="true"[^>]*>Upcoming/);
    expect(t).toContain("Join Now");
  });

  it("?when=past shows past activities with their date and no Join button", () => {
    const html = render("/activities/nearby-activities?when=past", "?when=past", [act(2, "Old one", at(-5))]);
    const t = text(html);
    expect(t).toContain("Old one");
    expect(t).toContain("Took place on");
    expect(t).not.toContain("Join Now");
    expect(html).toMatch(/aria-pressed="true"[^>]*>Past/);
  });

  it("an empty past list says so", () => {
    const t = text(render("/activities/nearby-activities?when=past", "?when=past", []));
    expect(t).toContain("No activities took place in the last 90 days.");
  });
});
