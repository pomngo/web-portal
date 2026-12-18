import { Link, useParams, useSearchParams } from "react-router-dom";
import NearbyActivities from "../../components/home/NearbyActivities";
import HomeLoader, { CardSkeleton } from "../../../../components/common/HomeLoader";
import PageHeader from "../../../../components/common/PageHeader";
import InfiniteScroll from "react-infinite-scroll-component";
import ErrorState from "../../../../components/common/ErrorState";
import SEOHead from "../../../../components/common/SEOHead";
import { useInfiniteActivities } from "../../../../hooks/useActivitiesQuery";
import { useSyncFilters } from "../../../../utils/filter";
import { encodeId } from "../../../../utils/idEncoder";
import EmptyState from "../../../../components/common/EmptyState";
import {
  PAST_ACTIVITY_WINDOW_DAYS,
  pastActivities,
  upcomingActivities,
  withWhen,
  type ActivityWhen,
} from "../../../../utils/activityTime";

const getSlugMeta = (slug?: string) => {
  const s = (slug || "").toLowerCase();
  if (s === "weekend-activities" || s === "this-weekend" || s === "things-to-do-this-weekend") {
    return {
      title: "Things to Do This Weekend | Weekend Activities Near Me | FlocknGo",
      description: "Looking for things to do this weekend? Discover top weekend activities near me, fun local events, and book event tickets online with FlocknGo.",
      h1: "Things to Do This Weekend & Weekend Activities Near Me",
    };
  }
  if (s === "workshops" || s === "workshops-near-me" || s === "hobby-classes") {
    return {
      title: "Workshops Near Me | Creative & Hobby Classes | FlocknGo Events",
      description: "Find exciting workshops near me, hobby classes, and creative skill sessions. Book workshop and event tickets online on FlocknGo.",
      h1: "Workshops & Learning Activities Near Me",
    };
  }
  if (s === "community-events" || s === "community-activities" || s === "group-activities") {
    return {
      title: "Community Events Near Me | Local Community Activities | FlocknGo",
      description: "Join community events near me, group activities, and local social gatherings. Connect with people in your city on FlocknGo.",
      h1: "Community Events & Local Group Activities Near Me",
    };
  }
  if (s === "upcoming-events-india" || s === "events-in-india" || s === "cultural-events") {
    return {
      title: "Upcoming Events in India | Cultural, Live & Networking Events | FlocknGo",
      description: "Browse top upcoming events in India, cultural events, live entertainment, and networking meetups. Book event tickets online.",
      h1: "Upcoming Events in India",
    };
  }
  if (s === "explore-activities" || s === "explore") {
    return {
      title: "Upcoming Events Near Me | Events This Weekend & City Activities | FlocknGo",
      description: "Explore upcoming events near me and activities in your city. Find things to do this weekend, workshops, and book event tickets online.",
      h1: "Explore Upcoming Events & Activities Near Me",
    };
  }
  if (s === "nearby-activities" || s === "nearby" || s === "events-near-me") {
    return {
      title: "Activities Near Me | Events Happening Today & Fun Things to Do | FlocknGo",
      description: "Discover fun activities near me and events happening today. Browse local events near you and book event tickets online with FlocknGo.",
      h1: "Activities Near Me & Local Events",
    };
  }
  const formatted = slug
    ? slug.split("-").map((w) => w.charAt(0).toUpperCase() + w.slice(1).toLowerCase()).join(" ")
    : "Activities";
  return {
    title: `${formatted} - Upcoming Events & Activities Near Me | FlocknGo`,
    description: `Discover ${formatted} and upcoming events in India. Find activities near me, workshops, and book event tickets online on FlocknGo.`,
    h1: `${formatted} - Upcoming Events & Activities`,
  };
};

const AllActivities = () => {
  useSyncFilters();
  const { search_by } = useParams();
  const slugMeta = getSlugMeta(search_by);
  const [searchParams, setSearchParams] = useSearchParams();
  // FLOC-2680: the list shows upcoming activities unless ?when=past asks for the ones that already took place.
  const when: ActivityWhen = searchParams.get("when") === "past" ? "past" : "upcoming";
  const isPast = when === "past";
  const showWhen = (next: ActivityWhen) => {
    const params = new URLSearchParams(searchParams);
    if (next === "past") params.set("when", "past");
    else params.delete("when");
    setSearchParams(params, { replace: true });
  };
  const activityQueryString = (() => {
    const params = new URLSearchParams();
    const loc = searchParams.get("location");
    const interest = searchParams.get("interest");
    const date = searchParams.get("created_date");
    if (loc) params.set("location", loc);
    if (interest) params.set("interest", interest);
    if (date) params.set("created_date", date);
    return withWhen(params.toString(), when);
  })();

  const {
    data,
    isLoading: loading,
    isFetchingNextPage,
    error,
    fetchNextPage,
    hasNextPage,
    refetch,
  } = useInfiniteActivities(activityQueryString, 10);

  const activityList = data?.pages.flatMap((page) => page.items) || [];

  const filteredActivityList = isPast
    ? pastActivities(activityList.filter((act) => !act.is_fallback))
    : upcomingActivities(activityList);
  // Recommendations are not shown for past activities, so there is nothing more to load once they start.
  const hasMore = Boolean(hasNextPage) && !(isPast && activityList.some((act) => act.is_fallback));

  const handleRetry = () => {
    refetch();
  };

  if (error && activityList.length === 0) {
    return (
      <div className="flex min-h-screen items-center justify-center px-16 py-10">
        <ErrorState title="Unable to load Activities" message={error.message} onRetry={handleRetry} />
      </div>
    );
  }

  return (
    <main className="flex min-h-screen flex-col gap-16 px-4 py-10 sm:px-6 md:px-8 lg:px-12 xl:px-16">
      <SEOHead
        title={slugMeta.title}
        description={slugMeta.description}
        canonicalPath={`/activities/${search_by || "nearby-activities"}`}
        domain="events"
      />
      <h1 className="sr-only">{slugMeta.h1}</h1>
      {/* Nearby Communities */}
      <section className="">
        <PageHeader slug={search_by} />

        {/* Discovery Subtitle & Counter */}
        <div className="mb-6 flex flex-wrap items-center justify-between gap-3 border-b border-slate-100 pb-3 text-xs sm:text-sm text-slate-500">
          <p>Discover spontaneous meetups, workshops, fitness runs, and gatherings hosted by trusted local communities.</p>
          <div className="flex items-center gap-3">
            {filteredActivityList.length > 0 && (
              <span className="font-semibold text-btn01 bg-orange-50 px-2.5 py-1 rounded-full text-xs">
                {filteredActivityList.length}+ gatherings
              </span>
            )}
            <div role="group" aria-label="Show upcoming or past activities" className="flex rounded-full border border-app-line bg-white p-1">
              {(["upcoming", "past"] as const).map((option) => (
                <button
                  key={option}
                  type="button"
                  aria-pressed={when === option}
                  onClick={() => showWhen(option)}
                  className={`cursor-pointer rounded-full px-3 py-1 text-xs font-semibold transition-colors sm:text-sm ${
                    when === option ? "bg-app-brand text-white" : "text-app-muted hover:text-app-ink"
                  }`}
                >
                  {option === "upcoming" ? "Upcoming" : "Past"}
                </button>
              ))}
            </div>
          </div>
        </div>

        {loading && activityList.length === 0 ? (
          <HomeLoader type="all-activities" />
        ) : filteredActivityList.length === 0 && !hasMore ? (
          <EmptyState
            message={isPast ? `No activities took place in the last ${PAST_ACTIVITY_WINDOW_DAYS} days.` : "No upcoming activities found"}
          />
        ) : (
          <InfiniteScroll
            dataLength={filteredActivityList.length}
            next={fetchNextPage}
            hasMore={hasMore}
            scrollThreshold={0.8}
            loader={
              <div className="my-8 flex justify-center items-center py-4">
                <div className="h-8 w-8 animate-spin rounded-full border-4 border-orange-200 border-t-[#E75B28]" />
              </div>
            }
            endMessage={
              <p className="text-secondary my-6 py-4 text-center text-sm font-medium">No more activities to load.</p>
            }
          >
            <div className="grid grid-cols-2 gap-2.5 gap-y-8 sm:gap-4 sm:gap-y-12 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-5">
              {filteredActivityList.map((activity) => (
                <Link
                  key={activity.id}
                  to={`/communities/${encodeId(activity.flock_id || activity.id)}/activities/${encodeId(activity.id)}/detail`}
                  className="block h-full"
                >
                  <NearbyActivities activity={activity} past={isPast} />
                </Link>
              ))}
              {isFetchingNextPage &&
                Array.from({ length: 5 }).map((_, i) => (
                  <CardSkeleton key={`skeleton-loading-${i}`} />
                ))}
            </div>
          </InfiniteScroll>
        )}
      </section>
    </main>
  );
};

export default AllActivities;
