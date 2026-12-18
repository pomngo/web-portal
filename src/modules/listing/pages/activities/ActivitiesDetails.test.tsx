// FLOC-2680: an activity that is over shows "This activity has ended" instead of "Join Activity".
// Rendered to HTML with mocked API data.
import { renderToStaticMarkup } from "react-dom/server";
import { MemoryRouter, Route, Routes } from "react-router-dom";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { describe, expect, it } from "vitest";
import ActivitiesDetails from "./ActivitiesDetails";
import { encodeId } from "../../../../utils/idEncoder";

const day = 24 * 3600 * 1000;
const at = (offsetDays: number) => new Date(Date.now() + offsetDays * day).toISOString();

const render = (details: Record<string, unknown>) => {
  const client = new QueryClient();
  client.setQueryData(["activityDetails", 5], { id: 5, name: "Sunday Trek", flock_id: 7, flock_name: "Pune Runners", ...details });
  return renderToStaticMarkup(
    <QueryClientProvider client={client}>
      <MemoryRouter initialEntries={[`/communities/${encodeId(7)}/activities/${encodeId(5)}/detail`]}>
        <Routes>
          <Route path="/communities/:cid/activities/:id/detail" element={<ActivitiesDetails />} />
        </Routes>
      </MemoryRouter>
    </QueryClientProvider>
  );
};

describe("Activity page: Join only while the activity is on (FLOC-2680)", () => {
  it("a past activity says it has ended and offers no Join", () => {
    const html = render({ start_date_time: at(-3), end_date_time: at(-2) });
    expect(html).toContain("This activity has ended");
    expect(html).not.toContain("Join Activity");
  });

  it("an upcoming activity keeps its Join button", () => {
    const html = render({ start_date_time: at(2), end_date_time: at(3) });
    expect(html).toContain("Join Activity");
    expect(html).not.toContain("This activity has ended");
  });

  it("an activity still running (started, not ended) keeps its Join button", () => {
    const html = render({ start_date_time: at(-2), end_date_time: at(1) });
    expect(html).toContain("Join Activity");
  });
});

describe("Activity page: its date is when it starts (FLOC-2680)", () => {
  // Activity 21768 on dev: 2 Dec 08:00 to 3 Dec 08:00. No offset, so it reads the same in any time zone.
  const html = render({ start_date_time: "2026-12-02T08:00:00", end_date_time: "2026-12-03T08:00:00" });

  it("the page and phone lines show the range from the start, not only the end", () => {
    expect(html).toContain("Wed 2 Dec, 8:00 AM to Thu 3 Dec 2026, 8:00 AM");
    expect(html).not.toContain(">Thu 3 Dec 2026, 8:00 AM<");
    expect(html).not.toContain("3 Thu, Dec 2026");
  });

  it("the Activity Timing card shows the range too", () => {
    expect(html).toContain("2 Dec, 8:00 AM to 3 Dec, 8:00 AM");
  });
});
