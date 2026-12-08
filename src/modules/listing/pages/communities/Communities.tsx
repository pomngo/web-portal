import { Link, useSearchParams } from "react-router-dom";
import InterestChips from "../../components/common/InterestChips";
import { useState } from "react";
import { ResponsiveCardListSkeleton, ResponsiveBentoCommunityListSkeleton } from "../../../../components/common/HomeLoader";
import { Icons } from "../../../../constants/icons";
import CommunitiesCard from "../../components/home/CommunitiesCard";
import TitleText from "../../../../components/common/TitleText";
import GradientLinkButton from "../../../../components/common/GradientLinkButton";
import NearbyCommunity from "../../components/home/NearbyCommunity";
import ErrorState from "../../../../components/common/ErrorState";
import EmptyState from "../../../../components/common/EmptyState";
import SEOHead from "../../../../components/common/SEOHead";
import { useCommunities } from "../../../../hooks/useCommunitiesQuery";
import { useQueryClient } from "@tanstack/react-query";
import { useSyncFilters, evictFilterFromCache } from "../../../../utils/filter";
import { encodeId } from "../../../../utils/idEncoder";

const Communities = () => {
  useSyncFilters();
  const queryClient = useQueryClient();
  const [selectedFilter, setSelectedFilter] = useState(() => sessionStorage.getItem("communities_page_filter") || "");
  const [searchParams] = useSearchParams();

  const handleSetSelectedFilter = (value: React.SetStateAction<string>) => {
    setSelectedFilter((prev) => {
      const next = typeof value === "function" ? value(prev) : value;
      if (next) {
        sessionStorage.setItem("communities_page_filter", next);
      } else {
        sessionStorage.removeItem("communities_page_filter");
        if (prev) {
          evictFilterFromCache(queryClient, "interest", prev);
        }
      }
      return next;
    });
  };

  // Combine query parameters for React Query key-based caching
  const communityQueryString = (() => {
    const params = new URLSearchParams();
    const loc = searchParams.get("location");
    const interest = selectedFilter || searchParams.get("interest");
    const date = searchParams.get("created_date");
    if (loc) params.set("location", loc);
    if (interest) params.set("interest", interest);
    if (date) params.set("created_date", date);
    return params.toString() ? `?${params.toString()}` : "";
  })();

  // Fetch communities (Query Keys include the query strings for caching)
  const {
    data: nearbyCommunityList = [],
    isLoading: nearbyLoading,
    error: nearbyError,
    refetch: refetchNearby,
  } = useCommunities(communityQueryString);

  const allCommunitiesQueryString = communityQueryString;

  const {
    data: allCommunitiesList = [],
    isLoading: communityLoading,
    error: communityError,
    refetch: refetchCommunity,
  } = useCommunities(allCommunitiesQueryString);

  const handleRetry = () => {
    refetchNearby();
    refetchCommunity();
  };

  const error = nearbyError || communityError;
  const communityList = nearbyCommunityList; // placeholder for initial length check



  if (error && communityList.length === 0) {
    return (
      <div className="flex min-h-screen items-center justify-center px-16 py-10">
        <ErrorState title="Unable to load Communities" message={error.message} onRetry={handleRetry} />
      </div>
    );
  }

  // Fallback Logic
  const isNearbyCommunitiesFallback = nearbyCommunityList.some((community: any) => community.is_fallback);
  const filteredNearbyCommunities = nearbyCommunityList;

  const isCommunitiesFallback = allCommunitiesList.some((community: any) => community.is_fallback);
  const filteredCommunities = allCommunitiesList;

  const isCommunityFiltered = !!selectedFilter || !!searchParams.get("interest") || !!searchParams.get("location") || !!searchParams.get("created_date");
  const activeInterest = selectedFilter || searchParams.get("interest") || "";
  const activeLocation = searchParams.get("location") || "";
  let pageTitle = "Communities & Social Groups in India | FlocknGo";
  let pageDescription = "Discover active community communities, interest-based clubs, and social groups across India. Connect with like-minded people and attend gatherings on FlocknGo.";
  let pageH1 = "Communities & Social Groups";

  if (activeLocation && activeInterest) {
    const formattedInterest = activeInterest.charAt(0).toUpperCase() + activeInterest.slice(1);
    pageTitle = `${formattedInterest} Communities & Groups in ${activeLocation} | FlocknGo`;
    pageDescription = `Connect with ${activeInterest} community communities and social clubs in ${activeLocation}. Join local groups and attend gatherings on FlocknGo.`;
    pageH1 = `${formattedInterest} Communities & Groups in ${activeLocation}`;
  } else if (activeLocation) {
    pageTitle = `Community Groups & Communities in ${activeLocation} | FlocknGo`;
    pageDescription = `Discover local community communities, social clubs, and hobby groups in ${activeLocation}. Connect with organizers and members on FlocknGo.`;
    pageH1 = `Community Groups & Communities in ${activeLocation}`;
  } else if (activeInterest) {
    const formattedInterest = activeInterest.charAt(0).toUpperCase() + activeInterest.slice(1);
    pageTitle = `${formattedInterest} Communities & Social Groups | FlocknGo`;
    pageDescription = `Find ${activeInterest} community communities and interest groups across India. Connect with clubs and participate in activities on FlocknGo.`;
    pageH1 = `${formattedInterest} Communities & Social Groups`;
  }

  return (
    <main className="flex min-h-screen flex-col gap-16 px-4 py-10 sm:px-6 md:px-8 lg:px-12 xl:px-16">
      <SEOHead
        title={pageTitle}
        description={pageDescription}
        canonicalPath="/communities"
        domain="events"
        schemaType="ItemList"
        schemaData={{
          items: filteredNearbyCommunities.map((f: any) => ({
            name: f.name || f.flock_name || f.title || "Community",
            url: `https://events.flockngo.com/communities/${encodeId(f.id || f.flock_id)}/detail`,
          })),
        }}
      />
      <h1 className="sr-only">{pageH1}</h1>
      {/* Nearby Communities */}
      <section className="">
        {/* Heading */}
        <div className="mb-4 flex justify-between">
          <div className="">
            <TitleText title={isCommunityFiltered ? "Filtered Communities" : "Communities"} />
            <p className="text-secondary text-base">Enable your location to get personalized results.</p>
          </div>
          <div className="">
            <GradientLinkButton to="/communities/nearby-communities" />
          </div>
        </div>

        {isNearbyCommunitiesFallback && (
          <p className="text-btn01 text-xs font-semibold mb-4 bg-orange-50/50 border border-orange-100 rounded-xl px-4 py-2.5 w-fit">
            No communities match your current search/location. Showing recommendations:
          </p>
        )}

        {nearbyLoading ? (
          <ResponsiveCardListSkeleton />
        ) : filteredNearbyCommunities.length === 0 ? (
          <EmptyState message="No nearby communities found" />
        ) : (
          <>
            <div className="scrollbar-hide flex snap-x snap-mandatory gap-3 overflow-x-auto pb-2 lg:hidden">
              {filteredNearbyCommunities.slice(0, 5).map((community) => (
                <div key={community.id} className="w-[calc(50%-6px)] min-w-[calc(50%-6px)] max-w-[calc(50%-6px)] flex-shrink-0 snap-start sm:w-auto sm:min-w-[240px] sm:max-w-[280px]">
                  <Link to={`/communities/${encodeId(community.id)}/detail`} className="block h-full">
                    <NearbyCommunity community={community} />
                  </Link>
                </div>
              ))}
            </div>

            {/* Activities List */}
            <div className="hidden gap-8 md:gap-4 lg:grid lg:grid-cols-5">
              {filteredNearbyCommunities.slice(0, 5).map((community) => (
                <Link key={community.id} to={`/communities/${encodeId(community.id)}/detail`}>
                  <NearbyCommunity community={community} />
                </Link>
              ))}
            </div>
          </>
        )}

        {/* Filter Chips */}
        <InterestChips
          selectedFilter={selectedFilter}
          setSelectedFilter={handleSetSelectedFilter}
        />
      </section>

      {/* Communities */}
      <section>
        <div className="mb-4 flex items-center justify-between">
          <div>
            <TitleText title={isCommunityFiltered ? "Filtered Communities" : "Communities"} />
          </div>

          <div>
            <GradientLinkButton to="/communities/all-communities" />
          </div>
        </div>

        {isCommunitiesFallback && (
          <p className="text-btn01 text-xs font-semibold mb-4 bg-orange-50/50 border border-orange-100 rounded-xl px-4 py-2.5 w-fit">
            No communities match your current search/location. Showing recommendations:
          </p>
        )}

        {communityLoading ? (
          <ResponsiveBentoCommunityListSkeleton />
        ) : filteredCommunities.length === 0 ? (
          <EmptyState message="No communities found" />
        ) : (
          <>
            {/* Mobile Carousel */}
            <div className="scrollbar-hide flex snap-x snap-mandatory gap-3 overflow-x-auto pb-2 md:hidden">
              {filteredCommunities.slice(0, 5).map((community, index) => (
                <div key={community.id} className="w-[calc(50%-6px)] min-w-[calc(50%-6px)] max-w-[calc(50%-6px)] flex-shrink-0 snap-start sm:w-auto sm:min-w-[240px] sm:max-w-[280px]">
                  <CommunitiesCard card={community} index={index} isUniform={filteredCommunities.length < 5} />
                </div>
              ))}
            </div>

            {/* Desktop Grid */}
            <div className="hidden auto-rows-auto grid-cols-1 gap-4 md:grid md:grid-cols-12">
              {filteredCommunities.slice(0, 5).map((community, index) => (
                <CommunitiesCard key={community.id} card={community} index={index} isUniform={filteredCommunities.length < 5} />
              ))}
            </div>
          </>
        )}
      </section>

      {/* Featured Location Communities */}
      <section className="border-t border-slate-200/60 pt-8 pb-4">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div>
            <h2 className="text-primary-dark text-base sm:text-lg font-bold">
              Looking for local communities?
            </h2>
            <p className="text-secondary/70 text-xs sm:text-sm">
              Discover active community groups and communities by city.
            </p>
          </div>
          <Link
            to="/communities/location/pune"
            className="from-btn02 to-btn01 inline-flex items-center justify-center gap-2 rounded-full bg-linear-to-tr px-5 py-2.5 text-xs sm:text-sm font-semibold text-white shadow-xs transition-all duration-300 hover:scale-105 active:scale-95 w-fit"
          >
            <span>Explore Communities in Pune</span>
            <Icons.rightArrow className="h-4 w-4 text-white" />
          </Link>
        </div>
      </section>
    </main>
  );
};

export default Communities;
