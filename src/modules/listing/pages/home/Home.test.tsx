// FLOC-2680: the home page shows only upcoming activities under "Nearby Activities", and a separate
// "Past activities" section that is hidden when there are none. Rendered to HTML with mocked API data.
import { renderToStaticMarkup } from "react-dom/server";
import { MemoryRouter } from "react-router-dom";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { beforeAll, describe, expect, it } from "vitest";
import Home from "./Home";
import type { ActivityItem } from "../../../../types";

const text = (html: string) =>
  html
    .replace(/<[^>]+>/g, " ")
    .replace(/\s+/g, " ")
    .trim();
const day = 24 * 3600 * 1000;
const at = (offsetDays: number) => new Date(Date.now() + offsetDays * day).toISOString();

const act = (id: number, name: string, start: string, end?: string): ActivityItem => ({
  id,
  name,
  campaign_location: "Pune",
  flock_id: 7,
  flock_name: "Pune Runners",
  start_date_time: start,
  end_date_time: end,
});

beforeAll(() => {
  const store = new Map<string, string>();
  (globalThis as { sessionStorage?: unknown }).sessionStorage = {
    getItem: (k: string) => store.get(k) ?? null,
    setItem: (k: string, v: string) => void store.set(k, v),
    removeItem: (k: string) => void store.delete(k),
  };
});

const renderHome = (upcoming: ActivityItem[], past: ActivityItem[]) => {
  const client = new QueryClient();
  client.setQueryData(["communities", ""], []);
  client.setQueryData(["activities", "?when=upcoming"], upcoming);
  client.setQueryData(["activities", "?when=past"], past);
  return renderToStaticMarkup(
    <QueryClientProvider client={client}>
      <MemoryRouter>
        <Home />
      </MemoryRouter>
    </QueryClientProvider>
  );
};

describe("Home: upcoming and past activities", () => {
  it("lists upcoming under Nearby and past ones in their own section", () => {
    const html = renderHome(
      [act(1, "Tomorrow run", at(1)), act(9, "Stale run", at(-3), at(-3))],
      [act(2, "Last week trek", at(-7), at(-7))]
    );
    const t = text(html);
    const nearby = t.slice(t.indexOf("Nearby Activities"), t.indexOf("Past activities"));
    expect(nearby).toContain("Tomorrow run");
    // A finished activity never shows as upcoming, even if the API sends it.
    expect(t).not.toContain("Stale run");
    expect(t).toContain("Past activities");
    expect(t).toContain("Last week trek");
    expect(t).toContain("Took place on");
    expect(html).toContain("/activities/nearby-activities?when=past");
    // The past card has no Join button.
    const past = t.slice(t.indexOf("Past activities"));
    expect(past.slice(0, past.indexOf("Explore Activities"))).not.toContain("Join Now");
  });

  it("hides the past section when there is nothing to show", () => {
    const t = text(renderHome([act(1, "Tomorrow run", at(1))], []));
    expect(t).not.toContain("Past activities");
    expect(t).toContain("Tomorrow run");
  });

  it("hides the past section when the API only has recommendations", () => {
    const t = text(renderHome([], [{ ...act(2, "Elsewhere", at(-2), at(-2)), is_fallback: true }]));
    expect(t).not.toContain("Past activities");
    expect(t).toContain("No upcoming activities found");
  });
});

describe("Home: activities that fail to load (FLOC-2680)", () => {
  it("shows an error with Retry, not \"No upcoming activities found\"", () => {
    // retryOnMount off: the page shows the failed request as it is, instead of starting it again.
    const client = new QueryClient({ defaultOptions: { queries: { retryOnMount: false } } });
    client.setQueryData(["communities", ""], [{ id: 3, name: "Pune Runners", location: "Pune" }]);
    client.setQueryData(["activities", "?when=past"], []);
    client
      .getQueryCache()
      .build(client, { queryKey: ["activities", "?when=upcoming"] })
      .setState({ status: "error", error: new Error("Network Error"), fetchStatus: "idle" });
    const t = text(
      renderToStaticMarkup(
        <QueryClientProvider client={client}>
          <MemoryRouter>
            <Home />
          </MemoryRouter>
        </QueryClientProvider>
      )
    );
    expect(t).toContain("Pune Runners");
    expect(t).toContain("Unable to load activities");
    expect(t).toContain("Retry");
    expect(t).not.toContain("No upcoming activities found");
  });
});

