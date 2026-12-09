import { useQuery, useInfiniteQuery } from "@tanstack/react-query";
import api from "../services/api/axios";
import { ENDPOINTS } from "../services/api/endpoints";
import type { CommunityItem, CommunityDetailsResponse } from "../types";

const buildListUrl = (filter?: string) => {
  const cleanFilter = (filter || "").trim();
  if (!cleanFilter) return ENDPOINTS.CAMPAIGN.LIST;

  const baseHasQuery = ENDPOINTS.CAMPAIGN.LIST.includes("?");
  const filterHasQuery = cleanFilter.startsWith("?") || cleanFilter.startsWith("&");

  let query = cleanFilter;
  if (filterHasQuery) {
    query = cleanFilter.slice(1);
  }

  const separator = baseHasQuery ? "&" : "?";
  return `${ENDPOINTS.CAMPAIGN.LIST}${separator}${query}`;
};

const normalizeCommunityList = (payload: unknown): CommunityItem[] => {
  const raw =
    typeof payload === "object" && payload !== null && "data" in payload
      ? (payload as { data: unknown }).data
      : payload;

  if (Array.isArray(raw)) return raw as CommunityItem[];
  if (raw && typeof raw === "object") {
    const obj = raw as Record<string, unknown>;
    if (Array.isArray(obj.result)) return obj.result as CommunityItem[];
    if (Array.isArray(obj.results)) return obj.results as CommunityItem[];
    if (Array.isArray(obj.data)) return obj.data as CommunityItem[];
  }

  return [];
};

// 1. Hook for all communities list
export const useCommunities = (filter = "") => {
  return useQuery<CommunityItem[], Error>({
    queryKey: ["communities", filter],
    queryFn: async ({ signal }) => {
      const url = buildListUrl(filter);
      const res = await api.get(url, { signal });
      return normalizeCommunityList(res.data);
    },
    staleTime: 1000 * 60 * 5,
    gcTime: 1000 * 60 * 15,
  });
};

// 2. Hook for infinite paginated communities list
export const useInfiniteCommunities = (filter = "", offset = 6) => {
  return useInfiniteQuery<{ items: CommunityItem[]; page: number }, Error>({
    queryKey: ["communities", "infinite", filter, offset],
    queryFn: async ({ pageParam = 1, signal }) => {
      const pageNum = pageParam as number;
      const paginatedFilter = filter
        ? `${filter}&page=${pageNum}&offset=${offset}`
        : `page=${pageNum}&offset=${offset}`;
      const url = buildListUrl(paginatedFilter);
      const res = await api.get(url, { signal });
      const items = normalizeCommunityList(res.data);
      return { items, page: pageNum };
    },
    initialPageParam: 1,
    getNextPageParam: (lastPage) => {
      return lastPage.items.length === offset ? lastPage.page + 1 : undefined;
    },
    staleTime: 1000 * 60 * 5,
    gcTime: 1000 * 60 * 15,
  });
};

// 3. Hook for specific community details
export const useCommunityDetails = (communityId: number) => {
  return useQuery<CommunityDetailsResponse, Error>({
    queryKey: ["communityDetails", communityId],
    queryFn: async ({ signal }) => {
      const res = await api.get(`${ENDPOINTS.CAMPAIGN.DETAILS(communityId)}`, { signal });
      const communityData = res.data?.result ?? res.data?.data ?? res.data;
      return communityData;
    },
    enabled: !!communityId && !isNaN(communityId),
  });
};
