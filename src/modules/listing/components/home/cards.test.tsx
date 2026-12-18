// FLOC-2680: the Discovery cards were restyled to the FlocknGo app design. These checks render them to HTML and
// prove the content and actions are the same as before, and that the app's look (tokens) is applied.
import { renderToStaticMarkup } from "react-dom/server";
import { MemoryRouter } from "react-router-dom";
import { describe, expect, it } from "vitest";
import NearbyActivities from "./NearbyActivities";
import ExploreActivitiesCard from "./ExploreActivitiesCard";
import NearbyCommunity from "./NearbyCommunity";
import CommunitiesCard from "./CommunitiesCard";
import EmptyState from "../../../../components/common/EmptyState";
import TitleText from "../../../../components/common/TitleText";

const text = (html: string) => html.replace(/<[^>]+>/g, " ").replace(/\s+/g, " ").trim();

const activity = {
  id: 11,
  name: "Sunday 5K",
  description: "Easy run around the lake",
  campaign_location: "Cubbon Park, Bangalore",
  flock_name: "Bangalore Runners",
  start_date_time: "2027-01-10T06:00:00+05:30",
  entry_fee: 199,
  joined_member_count: 12,
};

describe("Discovery cards in the app design", () => {
  it.each([
    ["NearbyActivities", NearbyActivities],
    ["ExploreActivitiesCard", ExploreActivitiesCard],
  ])("%s keeps the same content and uses the app look", (_name, Card) => {
    const html = renderToStaticMarkup(<Card activity={activity} />);
    const t = text(html);
    for (const part of ["Bangalore Runners", "Sunday 5K", "Easy run around the lake", "10 Jan", "₹199", "Join Now"]) {
      expect(t).toContain(part);
    }
    expect(html).toContain("shadow-app-float");
    expect(html).toContain("bg-app-brand");
    expect(html).not.toContain("from-btn02");
  });

  it("an inactive activity still offers View Details, in the app's disabled style", () => {
    const html = renderToStaticMarkup(<NearbyActivities activity={{ ...activity, is_inactive: true }} />);
    expect(text(html)).toContain("View Details");
    expect(html).toContain("disabled");
    expect(html).toContain("bg-app-disabled");
  });

  it("community cards keep their name, text and Join button", () => {
    const community = { id: 5, name: "Bangalore Runners", location: "Bangalore", description: "Weekly runs for every pace" };
    const small = renderToStaticMarkup(<NearbyCommunity community={community} />);
    expect(text(small)).toContain("Bangalore Runners");
    expect(text(small)).toContain("Join Now");
    const big = renderToStaticMarkup(
      <MemoryRouter>
        <CommunitiesCard card={community} index={0} />
      </MemoryRouter>,
    );
    expect(text(big)).toContain("Weekly runs for every pace");
    expect(text(big)).toContain("Join Community");
    expect(big).toContain("bg-app-brand");
  });

  it("a past activity says when it took place and offers View, not Join (FLOC-2680)", () => {
    const past = { ...activity, start_date_time: "2026-12-02T07:00:00+05:30" };
    const t = text(renderToStaticMarkup(<NearbyActivities activity={past} past />));
    expect(t).toContain("Took place on 2 Dec 2026");
    expect(t).toContain("View");
    expect(t).toContain("Sunday 5K");
    expect(t).not.toContain("Join Now");
    expect(t).not.toContain("₹199");
    expect(renderToStaticMarkup(<NearbyActivities activity={past} past />)).not.toContain("<button");
  });

  it("titles and empty states use the app colours", () => {
    expect(renderToStaticMarkup(<TitleText title="Communities" />)).toContain("text-app-ink");
    const empty = renderToStaticMarkup(<EmptyState message="No communities found" />);
    expect(text(empty)).toContain("No communities found");
    expect(empty).toContain("shadow-app-float");
  });
});
