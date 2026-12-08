import { Link, useParams, useSearchParams } from "react-router-dom";
import PageHeader from "../../../../components/common/PageHeader";
import NearbyCommunity from "../../components/home/NearbyCommunity";
import InfiniteScroll from "react-infinite-scroll-component";
import ErrorState from "../../../../components/common/ErrorState";
import HomeLoader, { CardSkeleton } from "../../../../components/common/HomeLoader";
import SEOHead from "../../../../components/common/SEOHead";
import { useInfiniteCommunities } from "../../../../hooks/useCommunitiesQuery";
import { useSyncFilters } from "../../../../utils/filter";
import { encodeId } from "../../../../utils/idEncoder";
import { handleExternalRedirect } from "../../../../constants/urls";

const getCommunitieslugMeta = (slug?: string) => {
  const s = (slug || "").toLowerCase();
  if (s === "all-communities" || s === "community") {
    return {
      title: "Local Community Activities & Social Groups Near Me | FlocknGo",
      description: "Join local community activities, meetup groups, and social communities near you. Connect with like-minded local communities on FlocknGo.",
      h1: "Local Community Activities & Social Groups Near Me",
    };
  }
  if (s === "nearby-communities" || s === "nearby") {
    return {
      title: "Group Activities Near Me | Community Groups & Communities | FlocknGo",
      description: "Discover group activities near me and connect with nearby communities. Find social activities and interest groups in your city.",
      h1: "Group Activities & Communities Near Me",
    };
  }
  const formatted = slug
    ? slug.split("-").map((w) => w.charAt(0).toUpperCase() + w.slice(1).toLowerCase()).join(" ")
    : "Communities";
  return {
    title: `${formatted} - Communities & Group Activities | FlocknGo`,
    description: `Discover ${formatted} communities and group activities near you. Join interest clubs and social groups on FlocknGo.`,
    h1: `${formatted} - Communities & Group Activities`,
  };
};

const AllCommunities = () => {
  useSyncFilters();
  const { search_by } = useParams();
  const slugMeta = getCommunitieslugMeta(search_by);
  const [searchParams] = useSearchParams();
  const communityQueryString = (() => {
    const params = new URLSearchParams();
    const loc = searchParams.get("location");
    const interest = searchParams.get("interest");
    const date = searchParams.get("created_date");
    if (loc) params.set("location", loc);
    if (interest) params.set("interest", interest);
    if (date) params.set("created_date", date);
    return params.toString() ? `?${params.toString()}` : "";
  })();

  const {
    data,
    isLoading: loading,
    isFetchingNextPage,
    error,
    fetchNextPage,
    hasNextPage,
    refetch,
  } = useInfiniteCommunities(communityQueryString, 10);

  const communityList = data?.pages.flatMap((page) => page.items) || [];

  const filteredCommunityList = communityList;

  const handleRetry = () => {
    refetch();
  };

  if (error && communityList.length === 0) {
    return (
      <div className="flex min-h-screen items-center justify-center px-16 py-10">
        <ErrorState title="Unable to load Communities" message={error.message} onRetry={handleRetry} />
      </div>
    );
  }

  return (
    <main className="flex min-h-screen flex-col gap-16 px-4 py-10 sm:px-6 md:px-8 lg:px-12 xl:px-16">
      <SEOHead
        title={slugMeta.title}
        description={slugMeta.description}
        canonicalPath={`/communities/${search_by || "all-communities"}`}
        domain="events"
      />
      <h1 className="sr-only">{slugMeta.h1}</h1>
      {/* Nearby Communities */}
      <section className="">
        <PageHeader slug={search_by} />

        {/* Call to action for organisers */}
        <div className="mb-8 flex flex-col items-start justify-between gap-3 border-y border-slate-200 py-5 sm:flex-row sm:items-center">
          <div>
            <h2 className="text-base font-semibold text-primary-dark sm:text-lg">Run a group of your own?</h2>
            <p className="mt-1 max-w-xl text-sm text-secondary/80">
              Create a community on FlocknGo to schedule meetups and keep track of who is coming.
            </p>
          </div>
          <button
            onClick={() => handleExternalRedirect()}
            className="shrink-0 cursor-pointer rounded-xl from-btn02 to-btn01 bg-linear-to-tr to-75% px-4 py-2 text-sm font-semibold text-white"
          >
            Start a community
          </button>
        </div>

        {loading && communityList.length === 0 ? (
          <HomeLoader type="all-communities" />
        ) : (
          <InfiniteScroll
            dataLength={filteredCommunityList.length}
            next={fetchNextPage}
            hasMore={Boolean(hasNextPage)}
            scrollThreshold={0.8}
            loader={
              <div className="my-8 flex justify-center items-center py-4">
                <div className="h-8 w-8 animate-spin rounded-full border-4 border-orange-200 border-t-[#E75B28]" />
              </div>
            }
            endMessage={
              <p className="text-secondary my-6 py-4 text-center text-sm font-medium">No more communities are there.</p>
            }
          >
            <div className="grid grid-cols-2 gap-2.5 gap-y-8 sm:gap-4 sm:gap-y-12 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4 xl:grid-cols-5">
              {filteredCommunityList.map((community) => (
                <Link key={community.id} to={`/communities/${encodeId(community.id)}/detail`} className="block h-full">
                  <NearbyCommunity community={community} />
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

export default AllCommunities;
