import { useState, useMemo } from "react";
import type { AxiosError } from "axios";
import dayjs from "dayjs";
import { Link, useParams, useNavigate } from "react-router-dom";
import {
  ChevronLeft,
  Search,
  Users,
  Megaphone,
  BarChart3,
  Image as ImageIcon,
  FolderClosed,
  MapPin,
  Link as LinkIcon,
  ChevronRight,
  MoreVertical,
  Pencil,
  Plus,
  SlidersHorizontal,
  X,
  Calendar as CalendarIcon,
  PartyPopper,
} from "lucide-react";
import DetailsTopNav from "../../components/DetailsTopNav";
import SidebarCalendar from "../../components/communities/SidebarCalendar";
import CommunityDetailsLoader from "../../../../components/common/CommunityDetailsLoader";
import ErrorState from "../../../../components/common/ErrorState";
import { images } from "../../../../constants/images";
import type { ActivityItem } from "../../../../types";
import { ENDPOINTS } from "../../../../services/api/endpoints";
import SEOHead from "../../../../components/common/SEOHead";
import { useCommunityDetails } from "../../../../hooks/useCommunitiesQuery";
import JoinPromptPopup from "../../components/common/JoinPromptPopup";
import { handleExternalRedirect, SITE_URL } from "../../../../constants/urls";
import { encodeId, decodeId } from "../../../../utils/idEncoder";
import { getMemberCount, getLocation, getItemName } from "../../../../utils/dataHelper";

// Helper to extract the primary date string of an activity
const getActivityDateStr = (act: ActivityItem): string | undefined => {
  return (
    act.start_date_time ||
    act.start_date ||
    act.end_date_time ||
    act.end_date ||
    act.activity_date ||
    act.event_date ||
    act.date ||
    act.created_at
  );
};

// Helper for scheduled event date (strictly event time, avoiding created_at timestamp)
const getScheduledEventDateStr = (act: ActivityItem): string | undefined => {
  return (
    act.start_date_time ||
    act.start_date ||
    act.end_date_time ||
    act.end_date ||
    act.activity_date ||
    act.event_date ||
    act.date
  );
};

// Intelligent default date picker:
// 1. If today has an activity -> today
// 2. Else latest activity before today (most recent past activity)
// 3. Else nearest upcoming activity
// 4. If no activity at all in community -> fallback to today so calendar keeps current date selected & highlighted
const getSmartDefaultActivityDate = (activities: ActivityItem[]): Date => {
  const today = dayjs().startOf("day");
  const todayFormat = today.format("YYYY-MM-DD");

  if (!activities || activities.length === 0) {
    return new Date(); // If community has NO activities, fallback to current date
  }

  // Filter items with valid date (include all statuses)
  const validItems = activities.filter((act) => {
    const dateStr = getActivityDateStr(act);
    return dateStr && dayjs(dateStr).isValid();
  });

  if (validItems.length === 0) {
    return new Date(); // If no valid dates found, fallback to current date
  }

  // 1. Check if today has any scheduled activity (using real event time, not created_at)
  const hasTodayActivity = validItems.some((act) => {
    const eventDate = getScheduledEventDateStr(act);
    if (!eventDate) return false;
    return dayjs(eventDate).format("YYYY-MM-DD") === todayFormat;
  });
  if (hasTodayActivity) {
    return new Date();
  }

  // 2. Look for activities before today (sorted descending: latest past activity first)
  const pastItems = validItems
    .map((act) => {
      const dateStr = getActivityDateStr(act);
      return { act, date: dayjs(dateStr) };
    })
    .filter(({ date }) => date.isBefore(today, "day"))
    .sort((a, b) => b.date.valueOf() - a.date.valueOf());

  if (pastItems.length > 0) {
    return pastItems[0].date.toDate();
  }

  // 3. If no past activity exists, look for upcoming activities (sorted ascending: nearest future activity first)
  const futureItems = validItems
    .map((act) => {
      const dateStr = getActivityDateStr(act);
      return { act, date: dayjs(dateStr) };
    })
    .filter(({ date }) => date.isAfter(today, "day"))
    .sort((a, b) => a.date.valueOf() - b.date.valueOf());

  if (futureItems.length > 0) {
    return futureItems[0].date.toDate();
  }

  return dayjs(getActivityDateStr(validItems[0])).toDate();
};

// Helper to check if community has any activities
const getTrueLatestActivityDate = (activities: ActivityItem[]): Date | undefined => {
  if (!activities || activities.length === 0) return undefined;
  const validItems = activities.filter((act) => {
    const dateStr = getActivityDateStr(act);
    return dateStr && dayjs(dateStr).isValid();
  });
  if (validItems.length === 0) return undefined;
  return getSmartDefaultActivityDate(activities);
};

const CommunitiesDetails = () => {
  const { id } = useParams();
  const communityId = decodeId(id);
  const navigate = useNavigate();

  // State management
  const [isJoinPopupOpen, setIsJoinPopupOpen] = useState(false);
  const [joinPopupMessage, setJoinPopupMessage] = useState("");
  const [activeMobileTab, setActiveMobileTab] = useState<"activities" | "calendar">("activities");
  const [coverAspect, setCoverAspect] = useState<"vertical" | "horizontal" | null>(null);
  const [isDescExpanded, setIsDescExpanded] = useState(false);
  const [isInterestsModalOpen, setIsInterestsModalOpen] = useState(false);

  // Professional Filter Modal & Search Controls
  const [isFilterModalOpen, setIsFilterModalOpen] = useState(false);
  const [activitySearchQuery, setActivitySearchQuery] = useState("");
  const [selectedStatusFilter, setSelectedStatusFilter] = useState<"ALL" | "ONGOING" | "COMPLETED">("ALL");

  // User manual selection state:
  // null = auto-use smart default (activity date or today if no activity)
  // undefined = explicitly cleared date filter (show all activities)
  // Date = user clicked a specific date
  const [manualSelectedDate, setManualSelectedDate] = useState<Date | null | undefined>(null);
  const [manualMonth, setManualMonth] = useState<Date | null>(null);
  const [prevCommunityId, setPrevCommunityId] = useState(communityId);

  // Reset manual selection when switching to a different community
  if (communityId !== prevCommunityId) {
    setPrevCommunityId(communityId);
    setManualSelectedDate(null);
    setManualMonth(null);
  }

  // Show join prompt popup before any external redirect
  const handleActionClick = (label: string) => {
    if (label.toLowerCase().includes("join")) {
      setJoinPopupMessage(`Join ${communityName} to connect with members and participate in exclusive activities.`);
    } else {
      setJoinPopupMessage(`Join us first then you can see ${label.toLowerCase()} and all things`);
    }
    setIsJoinPopupOpen(true);
  };

  const handleBack = () => {
    if (window.history.length > 1) {
      navigate(-1);
    } else {
      navigate("/communities");
    }
  };

  const {
    data: selected_community,
    isLoading: selected_community_loading,
    error,
    refetch,
  } = useCommunityDetails(communityId);

  // Real community data from backend API
  const communityData = selected_community?.flock_details || selected_community?.result || selected_community?.data || selected_community;
  const communityName = getItemName(communityData, "Community");
  const communityDescription = communityData?.description || "Welcome to our community! Connect with members and explore our activities.";
  const MAX_COMMUNITY_DESC_CHARS = 240;
  const isLongCommunityDesc = communityDescription.length > MAX_COMMUNITY_DESC_CHARS;
  const displayCommunityDesc = isDescExpanded || !isLongCommunityDesc
    ? communityDescription
    : `${communityDescription.slice(0, MAX_COMMUNITY_DESC_CHARS).trim()}...`;
  const communityLocation = getLocation(communityData, "Pune");
  const memberCount = getMemberCount(communityData);

  // Derive Interests Hashtags from real backend data (standard + custom_interests)
  const communityInterests = useMemo(() => {
    const rawInterests = communityData?.interests;
    const customInterests = communityData?.custom_interests?.child_interests;
    const result: string[] = [];

    if (Array.isArray(rawInterests)) {
      rawInterests.forEach((item) => {
        if (typeof item === "object" && item?.name) {
          result.push(item.name);
        } else if (typeof item === "string" && item.trim()) {
          result.push(item.trim());
        }
      });
    }

    if (Array.isArray(customInterests)) {
      customInterests.forEach((c) => {
        if (typeof c === "object" && c?.name && !result.includes(c.name)) {
          result.push(c.name);
        } else if (typeof c === "string" && c.trim() && !result.includes(c.trim())) {
          result.push(c.trim());
        }
      });
    }

    return Array.from(new Set(result.filter(Boolean)));
  }, [communityData]);

  // Quick Action Links list (Updates, Polls, Gallery, Files)
  const quickLinks = [
    {
      icon: <Megaphone className="h-5 w-5 text-[#222222] stroke-[1.8]" />,
      label: "Updates",
    },
    {
      icon: <BarChart3 className="h-5 w-5 text-[#222222] stroke-[1.8]" />,
      label: "Polls",
    },
    {
      icon: <ImageIcon className="h-5 w-5 text-[#222222] stroke-[1.8]" />,
      label: "Gallery",
    },
    {
      icon: <FolderClosed className="h-5 w-5 text-[#222222] stroke-[1.8]" />,
      label: "Files",
    },
  ];

  // Real backend public activities from any possible API response path
  const realActivities: ActivityItem[] = useMemo(() => {
    const list =
      selected_community?.public_activities ||
      selected_community?.activities ||
      selected_community?.data?.public_activities ||
      selected_community?.result?.public_activities ||
      communityData?.public_activities ||
      communityData?.activities ||
      [];
    return Array.isArray(list) ? list : [];
  }, [selected_community, communityData]);

  const smartDefaultDate = useMemo(() => {
    return getSmartDefaultActivityDate(realActivities);
  }, [realActivities]);

  const latestAvailableActivityDate = useMemo(() => {
    return getTrueLatestActivityDate(realActivities);
  }, [realActivities]);

  // The active selected date (auto-falls back to smart default until user manual interaction)
  const selectedDate: Date | undefined = manualSelectedDate !== null ? manualSelectedDate : smartDefaultDate;

  // Calendar month follows the selected date unless manually paged
  const calendarMonth: Date = manualMonth || selectedDate || new Date();

  const handleSelectDate = (date: Date | undefined) => {
    setManualSelectedDate(date);
    if (date) {
      setManualMonth(date);
    }
  };

  const handleMonthChange = (month: Date) => {
    setManualMonth(month);
  };

  const filteredRealActivities = useMemo(() => {
    return realActivities.filter((act: ActivityItem) => {
      const title = (act.name || act.title || "").toLowerCase();
      const matchesSearch = !activitySearchQuery.trim() || title.includes(activitySearchQuery.toLowerCase());
      const status = (act.status || act.current_tab || "ONGOING").toUpperCase();
      const matchesStatus = selectedStatusFilter === "ALL" || status === selectedStatusFilter;

      let matchesDate = true;
      const dateStr = getActivityDateStr(act);

      if (selectedDate) {
        if (!dateStr) {
          matchesDate = false;
        } else {
          matchesDate = dayjs(dateStr).format("YYYY-MM-DD") === dayjs(selectedDate).format("YYYY-MM-DD");
        }
      }

      return matchesSearch && matchesStatus && matchesDate;
    });
  }, [realActivities, activitySearchQuery, selectedStatusFilter, selectedDate]);

  // Group and sort real activities by Month & Year (latest first)
  const groupedActivities = useMemo(() => {
    const sorted = [...filteredRealActivities].sort((a, b) => {
      const dateA = getActivityDateStr(a);
      const dateB = getActivityDateStr(b);
      if (!dateA) return 1;
      if (!dateB) return -1;
      return dayjs(dateB).valueOf() - dayjs(dateA).valueOf();
    });

    const groups: Record<string, ActivityItem[]> = {};
    sorted.forEach((act: ActivityItem) => {
      const dateStr = getActivityDateStr(act);
      const monthYear = dateStr ? dayjs(dateStr).format("MMMM YYYY").toUpperCase() : "ACTIVITIES";
      if (!groups[monthYear]) {
        groups[monthYear] = [];
      }
      groups[monthYear].push(act);
    });
    return groups;
  }, [filteredRealActivities]);

  if (selected_community_loading) {
    return <CommunityDetailsLoader />;
  }

  if (error && !selected_community) {
    const axiosError = error as AxiosError<{ message?: string }>;
    const errorStatus = axiosError?.response?.status;
    const errorMsg = axiosError?.response?.data?.message || axiosError?.message || "";

    const isNotFound =
      errorStatus === 404 ||
      errorMsg.toLowerCase().includes("not found") ||
      errorMsg.toLowerCase().includes("does not exist");

    if (isNotFound) {
      return (
        <>
          <SEOHead
            title="Community Not Found | FlocknGo Events"
            description="This community may have been deleted, or the link you followed might be incorrect."
            robots="noindex, nofollow"
          />
          <DetailsTopNav />
          <div className="flex min-h-[70vh] flex-col items-center justify-center bg-[#FFF6EE] p-6">
            <div className="animate-fade-in mx-auto my-12 flex max-w-md flex-col items-center justify-center rounded-3xl border border-[#FEEBD9] bg-white p-8 text-center shadow-xs">
              <div className="mb-6 flex h-16 w-16 items-center justify-center rounded-full bg-orange-50 text-[#E75B28]">
                <Search size={32} />
              </div>
              <h3 className="mb-2 text-xl font-bold text-slate-800">Community Not Found</h3>
              <p className="mb-8 max-w-xs text-sm leading-relaxed text-slate-500">
                This community may have been deleted, or the URL link you followed might be incorrect.
              </p>
              <Link
                to="/communities"
                className="from-btn02 to-btn01 bg-linear-to-tr to-75% flex cursor-pointer items-center gap-2 rounded-2xl px-6 py-3 font-semibold text-white shadow-md transition-all duration-300"
              >
                Go to Communities
              </Link>
            </div>
          </div>
        </>
      );
    }

    return (
      <div className="flex min-h-screen items-center justify-center bg-slate-50 p-6">
        <ErrorState title="Community Details Unavailable" message={errorMsg} onRetry={refetch} />
      </div>
    );
  }

  const coverImageUrl = communityData?.cover_image_s3key
    ? ENDPOINTS.BASE_URL.BASE_IMAGE_URL(communityData.cover_image_s3key)
    : undefined;

  const isCommunityPrivate = communityData?.is_private === true || communityData?.visibility === "private";
  const communityCanonicalPath = `/communities/${encodeId(communityId)}/detail`;
  const communitieseoTitle = `${communityName} - Community Group in ${communityLocation} | FlocknGo`;
  const communitieseoDesc = `${communityDescription.slice(0, 140).trim()}... Connect with like-minded people and join local community activities in ${communityLocation} on FlocknGo.`;

  return (
    <div className="min-h-screen text-slate-800 flex flex-col font-sans pb-24 bg-[#F8FAFC]">
      <SEOHead
        title={communitieseoTitle}
        description={communitieseoDesc}
        canonicalPath={communityCanonicalPath}
        domain="events"
        ogImage={coverImageUrl}
        robots={isCommunityPrivate ? "noindex, nofollow" : undefined}
        schemaType="SocialGroup"
        schemaData={{
          name: communityName,
          url: `${SITE_URL}${communityCanonicalPath}`,
          location: communityLocation,
        }}
      />
      {/* Top Header Navbar */}
      {/* <DetailsTopNav /> */}

      {/* MOBILE FULL WIDTH COVER BANNER WITH INSIDE OVERLAY ICONS (< lg) */}
      <div className="relative flex justify-center items-center w-full h-64 sm:h-80 overflow-hidden bg-slate-900/10 lg:hidden">
        {/* Ambient Blur Backdrop */}
        <img
          src={
            communityData?.cover_image_s3key
              ? ENDPOINTS.BASE_URL.BASE_IMAGE_URL(communityData.cover_image_s3key)
              : images.default_community_banner
          }
          alt=""
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 h-full w-full object-cover blur-2xl opacity-40 scale-125 select-none"
        />
        <div className="pointer-events-none absolute inset-0 bg-gradient-to-b from-black/50 via-transparent to-black/30" />

        <img
          src={
            communityData?.cover_image_s3key
              ? ENDPOINTS.BASE_URL.BASE_IMAGE_URL(communityData.cover_image_s3key)
              : images.default_community_banner
          }
          alt={communityName}
          onLoad={(e) => {
            const { naturalWidth, naturalHeight } = e.currentTarget;
            setCoverAspect(naturalHeight > naturalWidth ? "vertical" : "horizontal");
          }}
          className={`relative z-10 transition-all duration-300 ${coverAspect === "vertical"
              ? "h-full w-auto max-w-full object-contain mx-auto"
              : coverAspect === "horizontal"
                ? "w-full h-auto max-h-full object-contain my-auto"
                : "max-h-full max-w-full object-contain"
            }`}
          onError={(e) => {
            e.currentTarget.onerror = null;
            (e.target as HTMLImageElement).src = images.default_community_banner;
          }}
        />

        {/* Back and 3-Dot Options Overlay inside banner (Chat icon removed) */}
        <div className="absolute top-4 left-4 right-4 flex items-center justify-between z-20">
          <button
            onClick={handleBack}
            className="p-2 bg-black/40 hover:bg-black/60 backdrop-blur-md rounded-full transition cursor-pointer text-white shadow-md"
          >
            <ChevronLeft className="h-5 w-5 stroke-[2.5]" />
          </button>
          <button
            onClick={() => handleActionClick("Options")}
            className="p-2 bg-black/40 hover:bg-black/60 backdrop-blur-md rounded-full transition cursor-pointer text-white shadow-md"
          >
            <MoreVertical className="h-5 w-5" />
          </button>
        </div>
      </div>

      {/* Hero Section Container for DESKTOP (Soft warm peach background #FFF6EE) */}
      <div className="hidden lg:block bg-[#FFF6EE] border-b border-[#FEEBD9] py-6 sm:py-8 px-4 sm:px-6 md:px-8 lg:px-12 xl:px-16">
        <div className="max-w-[1440px] mx-auto space-y-6">
          {/* Desktop Breadcrumbs & Action Row */}
          <div className="flex items-center justify-between">
            <nav aria-label="Breadcrumb" className="flex items-center gap-2 text-xs sm:text-sm text-slate-500 font-medium">
              <Link to="/" className="hover:text-btn01 transition">Home</Link>
              <span>/</span>
              <Link to="/communities" className="hover:text-btn01 transition">Communities</Link>
              <span>/</span>
              <span className="text-slate-800 font-semibold truncate max-w-[260px]">{communityName}</span>
            </nav>

            <div className="flex items-center gap-2">
              <button
                onClick={handleBack}
                className="h-9 px-3.5 rounded-full bg-[#EFECE8] hover:bg-[#E2DFDA] flex items-center gap-1 text-xs font-semibold text-slate-700 transition cursor-pointer"
                title="Back to Communities"
              >
                <ChevronLeft className="h-4 w-4 stroke-[2.5]" />
                <span>Back</span>
              </button>

              <button
                onClick={() => handleActionClick("Options")}
                className="h-9 w-9 rounded-full bg-[#EFECE8] hover:bg-[#E2DFDA] flex items-center justify-center text-slate-700 transition cursor-pointer"
                title="Options"
              >
                <MoreVertical className="h-4 w-4" />
              </button>
            </div>
          </div>

          {/* Desktop Hero Grid (Left Cover Image, Right Info Details) */}
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-center">
            {/* Left Cover Image */}
            <div className="lg:col-span-6 xl:col-span-6">
              <div className="relative flex items-center justify-center rounded-[28px] overflow-hidden shadow-sm aspect-[16/9] w-full bg-slate-900/5">
                {/* Ambient Blur Backdrop */}
                <img
                  src={
                    communityData?.cover_image_s3key
                      ? ENDPOINTS.BASE_URL.BASE_IMAGE_URL(communityData.cover_image_s3key)
                      : images.default_community_banner
                  }
                  alt=""
                  aria-hidden="true"
                  className="pointer-events-none absolute inset-0 h-full w-full object-cover blur-2xl opacity-40 scale-125 select-none"
                />
                <div className="pointer-events-none absolute inset-0 bg-black/5" />

                <img
                  src={
                    communityData?.cover_image_s3key
                      ? ENDPOINTS.BASE_URL.BASE_IMAGE_URL(communityData.cover_image_s3key)
                      : images.default_community_banner
                  }
                  alt={communityName}
                  onLoad={(e) => {
                    const { naturalWidth, naturalHeight } = e.currentTarget;
                    setCoverAspect(naturalHeight > naturalWidth ? "vertical" : "horizontal");
                  }}
                  className={`relative z-10 transition-all duration-300 drop-shadow-sm ${coverAspect === "vertical"
                      ? "h-full w-auto max-w-full object-contain mx-auto"
                      : coverAspect === "horizontal"
                        ? "w-full h-auto max-h-full object-contain my-auto"
                        : "max-h-full max-w-full object-contain"
                    }`}
                  onError={(e) => {
                    e.currentTarget.onerror = null;
                    (e.target as HTMLImageElement).src = images.default_community_banner;
                  }}
                />
              </div>
            </div>

            {/* Right Info Details */}
            <div className="lg:col-span-6 xl:col-span-6 space-y-4">
              {/* Hashtag / Interest List */}
              {communityInterests.length > 0 && (
                <div className="flex flex-wrap items-center gap-1.5 text-sm font-semibold text-[#555555]">
                  {communityInterests.slice(0, 4).map((interest, idx) => (
                    <span
                      key={idx}
                      className="inline-flex items-center px-2.5 py-0.5 rounded-full bg-orange-50 text-[#E75B28] text-xs font-bold border border-[#FEEBD9]"
                    >
                      #{interest}
                    </span>
                  ))}
                  {communityInterests.length > 4 && (
                    <button
                      onClick={() => setIsInterestsModalOpen(true)}
                      className="text-[#E75B28] font-bold text-xs cursor-pointer hover:underline ml-1"
                    >
                      +{communityInterests.length - 4} more
                    </button>
                  )}
                </div>
              )}

              {/* Title */}
              <div className="flex items-center gap-2">
                <h1 className="text-3xl sm:text-4xl lg:text-4xl font-extrabold text-[#222222] tracking-tight leading-tight">
                  {communityName}
                </h1>
              </div>

              {/* Description with Expand/Collapse Text Protection */}
              <div className="space-y-1.5 max-w-xl">
                <p className="text-[#555555] text-sm sm:text-base font-medium leading-relaxed break-words">
                  {displayCommunityDesc}
                </p>
                {isLongCommunityDesc && (
                  <button
                    onClick={() => setIsDescExpanded(!isDescExpanded)}
                    className="text-[#E75B28] text-xs sm:text-sm font-bold hover:underline cursor-pointer transition inline-block pt-0.5"
                  >
                    {isDescExpanded ? "Show less" : "Read more"}
                  </button>
                )}
              </div>

              {/* Metadata List */}
              <div className="space-y-3 pt-3 text-sm font-semibold text-[#444444]">
                <div className="flex items-center gap-3">
                  <div className="flex items-center gap-2">
                    <Users className="h-4.5 w-4.5 text-[#555555] shrink-0" />
                    <button
                      onClick={() => handleActionClick("Members")}
                      className="underline underline-offset-4 cursor-pointer hover:text-[#E75B28] transition text-slate-800"
                    >
                      {memberCount} Members
                    </button>
                  </div>
                  <button
                    onClick={() => handleActionClick("Add Member")}
                    className="text-[#E75B28] hover:text-orange-700 transition cursor-pointer p-0.5"
                    title="Add Member"
                  >
                    <Plus className="h-4.5 w-4.5 stroke-[3]" />
                  </button>
                </div>

                <div className="flex items-center gap-3">
                  <div className="flex items-center gap-2">
                    <MapPin className="h-4.5 w-4.5 text-[#555555] shrink-0" />
                    <span>{communityLocation}</span>
                  </div>
                  <button
                    onClick={() => handleActionClick("Edit Location")}
                    className="text-[#E75B28] hover:text-orange-700 transition cursor-pointer p-0.5"
                    title="Edit Location"
                  >
                    <Pencil className="h-4 w-4 stroke-[2]" />
                  </button>
                </div>

                <div className="flex items-center gap-2">
                  <LinkIcon className="h-4.5 w-4.5 text-[#555555] shrink-0" />
                  <button
                    onClick={() => handleActionClick("Social Links")}
                    className="underline underline-offset-4 cursor-pointer hover:text-[#E75B28] transition text-slate-800"
                  >
                    Social Links
                  </button>
                </div>
              </div>

              {/* Action Buttons Row */}
              <div className="flex items-center gap-4 pt-4 border-t border-slate-100/60">
                <button
                  onClick={() => handleActionClick("Join Community")}
                  className="from-btn02 to-btn01 bg-linear-to-tr to-75% text-white font-bold text-sm px-6 py-3 rounded-2xl shadow-md transition-all duration-300 cursor-pointer flex items-center gap-2"
                >
                  <Plus className="h-4 w-4 stroke-[3]" />
                  <span>Join Community</span>
                </button>
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* MOBILE INFO & METADATA SECTION (< lg) */}
      <div className="lg:hidden px-4 py-5 space-y-4 bg-white border-b border-slate-100">
        {/* Mobile Interest Badges */}
        {communityInterests.length > 0 && (
          <div className="flex flex-wrap items-center gap-1.5 text-xs font-bold text-[#E75B28]">
            {communityInterests.slice(0, 3).map((interest, idx) => (
              <span
                key={idx}
                className="inline-flex items-center px-2 py-0.5 rounded-full bg-orange-50 text-[#E75B28] text-[11px] font-bold border border-[#FEEBD9]"
              >
                #{interest}
              </span>
            ))}
            {communityInterests.length > 3 && (
              <button onClick={() => setIsInterestsModalOpen(true)} className="ml-1 text-xs text-[#E75B28] font-extrabold underline cursor-pointer">
                +{communityInterests.length - 3}
              </button>
            )}
          </div>
        )}

        <div className="flex items-center gap-1.5">
          <h1 className="text-2xl font-bold text-[#222222] tracking-tight">{communityName}</h1>
        </div>

        <div className="space-y-1">
          <p className="text-slate-600 text-xs leading-relaxed break-words">{displayCommunityDesc}</p>
          {isLongCommunityDesc && (
            <button
              onClick={() => setIsDescExpanded(!isDescExpanded)}
              className="text-[#E75B28] text-xs font-bold hover:underline cursor-pointer transition inline-block pt-0.5"
            >
              {isDescExpanded ? "Show less" : "Read more"}
            </button>
          )}
        </div>

        <div className="space-y-2 pt-2 text-xs font-semibold text-slate-700 border-t border-slate-100">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2">
              <Users className="h-4 w-4 text-[#E75B28] shrink-0" />
              <button onClick={() => handleActionClick("Members")} className="underline">
                {memberCount} Members
              </button>
            </div>
            <button onClick={() => handleActionClick("Add Member")} className="text-[#E75B28] font-bold">
              +
            </button>
          </div>

          <div className="flex items-center gap-2">
            <MapPin className="h-4 w-4 text-[#E75B28] shrink-0" />
            <span>{communityLocation}</span>
          </div>

          <div className="flex items-center gap-2">
            <LinkIcon className="h-4 w-4 text-[#E75B28] shrink-0" />
            <button onClick={() => handleActionClick("Social Links")} className="underline">
              Social Links
            </button>
          </div>
        </div>

        {/* Action Button for Mobile (< lg) */}
        <div className="pt-2 border-t border-slate-100">
          <button
            onClick={() => handleActionClick("Join Community")}
            className="from-btn02 to-btn01 bg-linear-to-tr to-75% text-white font-bold text-xs w-full py-3 rounded-2xl shadow-md cursor-pointer text-center flex items-center justify-center gap-2 transition-all"
          >
            <Plus className="h-4 w-4 stroke-[3]" />
            <span>Join Community</span>
          </button>
        </div>

        {/* 4 Quick Action Buttons for Mobile (< lg) directly below Social Links */}
        <div className="grid grid-cols-4 gap-2.5 pt-3 border-t border-slate-100">
          {quickLinks.map((item) => (
            <button
              key={item.label}
              onClick={() => handleActionClick(item.label)}
              className="flex flex-col items-center justify-center p-2.5 rounded-2xl bg-slate-50 shadow-2xs transition cursor-pointer gap-1.5 border border-[#FEEBD9] hover:border-[#E75B28]"
            >
              <div className="bg-orange-50 p-2 rounded-full flex items-center justify-center">
                {item.icon}
              </div>
              <span className="text-[10px] font-bold text-slate-700">{item.label}</span>
            </button>
          ))}
        </div>
      </div>

      {/* Main Content Area */}
      <div className="max-w-[1440px] mx-auto px-4 py-8 sm:px-6 md:px-8 lg:px-12 xl:px-16 w-full space-y-8">
        {/* Quick Action 4 Cards Grid - Visible ONLY on Large Screens (lg:grid) */}
        <div className="hidden lg:grid grid-cols-2 lg:grid-cols-4 gap-5">
          {quickLinks.map((item) => (
            <button
              key={item.label}
              onClick={() => handleActionClick(item.label)}
              className="bg-[#FFF] hover:border-[#E75B28]/40 hover:bg-[#FFF0E6] rounded-[20px] p-5 flex items-center justify-between cursor-pointer shadow-2xs hover:shadow-xs transition-all duration-200 group text-left border border-slate-100"
            >
              <div className="flex items-center gap-3.5">
                <div className="h-10 w-10 rounded-xl flex items-center justify-center shrink-0">
                  {item.icon}
                </div>
                <span className="text-base font-semibold text-[#222222] group-hover:text-[#E75B28] transition-colors">
                  {item.label}
                </span>
              </div>
              <ChevronRight className="h-5 w-5 text-[#222222] group-hover:text-[#E75B28] transition-colors" />
            </button>
          ))}
        </div>

        {/* Mobile Tab Switcher (< lg) with Smooth Sliding Bottom Line */}
        <div className="lg:hidden w-full border-b border-slate-200 mb-6 bg-white sticky top-0 z-20">
          <div className="relative flex">
            <button
              onClick={() => setActiveMobileTab("activities")}
              className={`flex-1 py-3 text-center text-xs sm:text-sm font-bold transition-colors duration-300 cursor-pointer ${activeMobileTab === "activities" ? "text-[#E75B28]" : "text-slate-500 hover:text-slate-800"
                }`}
            >
              Activities ({filteredRealActivities.length})
            </button>
            <button
              onClick={() => setActiveMobileTab("calendar")}
              className={`flex-1 py-3 text-center text-xs sm:text-sm font-bold transition-colors duration-300 cursor-pointer ${activeMobileTab === "calendar" ? "text-[#E75B28]" : "text-slate-500 hover:text-slate-800"
                }`}
            >
              Calendar
            </button>

            {/* Smooth Sliding Underline Indicator Bar */}
            <div
              className="absolute bottom-0 h-0.5 bg-[#E75B28] rounded-full transition-all duration-300 ease-in-out"
              style={{
                width: "50%",
                transform: activeMobileTab === "activities" ? "translateX(0%)" : "translateX(100%)",
              }}
            />
          </div>
        </div>

        {/* Two-Column Main Layout: DESKTOP has Calendar on Left (4 cols) & Activities on Right (8 cols) */}
        <div className="grid grid-cols-12 gap-8">
          {/* Left Column on Desktop (> lg): Calendar Sidebar (4 cols on lg) */}
          <div
            className={`col-span-12 lg:col-span-4 ${activeMobileTab === "calendar" ? "block" : "hidden lg:block"
              } flex flex-col gap-6`}
          >
            <div className="bg-white rounded-[24px] border border-slate-100 p-6 shadow-2xs space-y-4">
              <SidebarCalendar
                activities={realActivities}
                selectedDate={selectedDate}
                onSelectDate={handleSelectDate}
                monthDate={calendarMonth}
                onMonthChange={handleMonthChange}
                onActionClick={handleActionClick}
                onActivityClick={(actId) => navigate(`/communities/${encodeId(communityId)}/activities/${encodeId(actId)}/detail`)}
              />
            </div>
          </div>

          {/* Right Column on Desktop (> lg): Activities Grid (8 cols on lg) */}
          <div
            className={`col-span-12 lg:col-span-8 ${activeMobileTab === "activities" ? "block" : "hidden lg:block"
              } bg-white rounded-[24px] border border-slate-100 p-6 sm:p-8 shadow-2xs flex flex-col gap-6`}
          >
            {/* Top Bar: Search Input Box + Filter Button */}
            <div className="flex items-center justify-between border-b border-slate-100 pb-3 gap-3">
              {/* Search Box instead of plain text header */}
              <div className="relative bg-slate-50 border border-slate-200 rounded-full px-3.5 py-1.5 flex items-center shadow-2xs focus-within:border-[#E75B28] transition-colors flex-1 max-w-xs sm:max-w-sm">
                <Search className="h-4 w-4 text-slate-400 shrink-0 mr-2" />
                <input
                  type="text"
                  placeholder="Search activity..."
                  value={activitySearchQuery}
                  onChange={(e) => setActivitySearchQuery(e.target.value)}
                  className="w-full bg-transparent text-xs font-semibold text-slate-800 focus:outline-none placeholder-slate-400"
                />
                {activitySearchQuery && (
                  <button
                    onClick={() => setActivitySearchQuery("")}
                    className="text-slate-400 hover:text-slate-600 cursor-pointer"
                  >
                    <X className="h-3.5 w-3.5" />
                  </button>
                )}
              </div>

              {/* Selected Date Badge (If calendar date selected) or Jump to Latest */}
              {selectedDate ? (
                <div className="flex items-center gap-1.5 bg-orange-50 border border-[#FEEBD9] text-[#E75B28] px-3 py-1 rounded-full text-xs font-bold shadow-2xs">
                  <CalendarIcon className="h-3.5 w-3.5 stroke-[2.5]" />
                  <span>
                    {dayjs(selectedDate).format("MMM D, YYYY")}
                    {dayjs(selectedDate).isSame(dayjs(), "day") ? " (Today)" : ""}
                  </span>
                  {realActivities.length > 0 && (
                    <button
                      onClick={() => handleSelectDate(undefined)}
                      className="ml-1 hover:text-orange-800 text-[#E75B28] cursor-pointer"
                      title="View All Activities (Clear Date Filter)"
                    >
                      <X className="h-3.5 w-3.5 stroke-[2.5]" />
                    </button>
                  )}
                </div>
              ) : latestAvailableActivityDate ? (
                <button
                  onClick={() => handleSelectDate(latestAvailableActivityDate)}
                  className="flex items-center gap-1.5 bg-slate-50 hover:bg-orange-50 border border-slate-200 hover:border-[#FEEBD9] text-slate-600 hover:text-[#E75B28] px-3 py-1 rounded-full text-xs font-bold transition shadow-2xs cursor-pointer"
                  title="Filter to Latest Activity"
                >
                  <CalendarIcon className="h-3.5 w-3.5" />
                  <span className="hidden sm:inline">Latest:</span>
                  <span>{dayjs(latestAvailableActivityDate).format("MMM D")}</span>
                </button>
              ) : null}

              {/* Filter Button (Opens Professional Modal) */}
              <button
                onClick={() => setIsFilterModalOpen(true)}
                className={`relative h-9 px-3.5 rounded-full border transition cursor-pointer flex items-center gap-2 text-xs font-bold shadow-2xs ${selectedStatusFilter !== "ALL" || activitySearchQuery || selectedDate
                  ? "bg-[#E75B28] border-[#E75B28] text-white"
                  : "bg-white border-slate-200 text-slate-700 hover:bg-slate-50"
                  }`}
                title="Filter Activities"
              >
                <SlidersHorizontal className="h-4 w-4 stroke-[2]" />
                <span>Filter</span>
                {(selectedStatusFilter !== "ALL" || activitySearchQuery || selectedDate) && (
                  <span className="h-2 w-2 rounded-full bg-amber-300" />
                )}
              </button>
            </div>

            {/* Grouped Real Activity Cards */}
            {Object.keys(groupedActivities).length > 0 ? (
              Object.entries(groupedActivities).map(([monthYear, activities]) => (
                <div key={monthYear} className="space-y-4">
                  {/* Month Section Header */}
                  <h4 className="text-sm font-semibold text-primary-dark border-b border-slate-100 pb-1">
                    {monthYear}
                  </h4>

                  {/* Activity Cards Grid */}
                  <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-5">
                    {activities.map((act: ActivityItem) => {
                      const status = (act.status || act.current_tab || "ONGOING").toUpperCase();
                      const actDateStr = getActivityDateStr(act);
                      const formattedDate = actDateStr
                        ? dayjs(actDateStr).format("ddd, MMM D, YYYY")
                        : "TBD";
                      const joinedCount = getMemberCount(act);

                      return (
                        <div key={act.id} className="flex flex-col">
                          {/* Date label header above card */}
                          <p className="text-xs font-bold text-slate-800 mb-1.5 flex items-center gap-1">
                            <CalendarIcon className="h-3 w-3 text-[#E75B28]" />
                            <span>{formattedDate}</span>
                          </p>

                          {/* Activity Card Container (Calls handleActionClick on click) */}
                          <div
                            onClick={() => navigate(`/communities/${encodeId(communityId)}/activities/${encodeId(act.id)}/detail`)}
                            className="bg-white border border-slate-100 hover:border-[#E75B28]/40 rounded-2xl p-3 shadow-2xs hover:shadow-xs transition flex items-center gap-3 cursor-pointer select-none group"
                          >
                            <img
                              src={
                                act.last_cover_image
                                  ? ENDPOINTS.BASE_URL.BASE_IMAGE_URL(act.last_cover_image)
                                  : act.cover_image?.[0] || images.default_community_banner
                              }
                              alt={act.name}
                              className="h-16 w-16 rounded-xl object-cover shrink-0 transition-transform"
                              onError={(e) => {
                                e.currentTarget.onerror = null;
                                (e.target as HTMLImageElement).src = images.default_community_banner;
                              }}
                            />

                            {/* Title & Info */}
                            <div className="min-w-0 flex-1 space-y-1">
                              <h5 className="text-xs font-bold text-slate-900 leading-snug truncate group-hover:text-[#E75B28] transition-colors">
                                {act.name}
                              </h5>

                              <p className="text-[10px] text-slate-500 font-medium truncate">
                                {joinedCount} members joined
                              </p>

                              {/* Status Badge */}
                              <span
                                className={`inline-block font-extrabold text-[9px] uppercase tracking-wider px-2.5 py-0.5 rounded-full ${status === "DRAFT"
                                  ? "bg-[#FFF0E6] text-[#E75B28]"
                                  : "bg-[#E8E5FF] text-[#5B4EFF]"
                                  }`}
                              >
                                {status}
                              </span>
                            </div>
                          </div>
                        </div>
                      );
                    })}
                  </div>
                </div>
              ))
            ) : (
              <div className="text-center py-16 text-slate-400 space-y-3 bg-slate-50/50 rounded-2xl border border-dashed border-slate-200 p-6">
                <PartyPopper className="h-8 w-8 text-slate-300 mx-auto" />
                <p className="text-sm font-semibold text-slate-700">No activities found</p>
                <p className="text-xs text-slate-500 max-w-sm mx-auto">
                  {realActivities.length === 0
                    ? "This community has no activities scheduled yet. Today's date is selected on the calendar so you can stay updated when new activities are posted!"
                    : selectedDate
                      ? `No activities scheduled on ${dayjs(selectedDate).format("MMM D, YYYY")}${dayjs(selectedDate).isSame(dayjs(), "day") ? " (Today)" : ""
                      }.`
                      : activitySearchQuery || selectedStatusFilter !== "ALL"
                        ? "No activities match your current filter settings."
                        : "No public activities available in this community yet."}
                </p>

                {/* Helpful Action Buttons */}
                <div className="flex flex-wrap items-center justify-center gap-2.5 pt-2">
                  {selectedDate && latestAvailableActivityDate && !dayjs(selectedDate).isSame(latestAvailableActivityDate, "day") && (
                    <button
                      onClick={() => handleSelectDate(latestAvailableActivityDate)}
                      className="px-4 py-2 text-xs font-bold bg-[#E75B28] text-white rounded-xl hover:bg-orange-600 transition shadow-xs cursor-pointer"
                    >
                      View Latest Activity ({dayjs(latestAvailableActivityDate).format("MMM D")})
                    </button>
                  )}

                  {selectedDate && realActivities.length > 0 && (
                    <button
                      onClick={() => handleSelectDate(undefined)}
                      className="px-4 py-2 text-xs font-bold border border-slate-200 text-slate-700 bg-white rounded-xl hover:bg-slate-50 transition shadow-2xs cursor-pointer"
                    >
                      View All Activities ({realActivities.length})
                    </button>
                  )}

                  {(activitySearchQuery || selectedStatusFilter !== "ALL") && (
                    <button
                      onClick={() => {
                        setActivitySearchQuery("");
                        setSelectedStatusFilter("ALL");
                      }}
                      className="px-4 py-2 text-xs font-bold text-[#E75B28] hover:underline cursor-pointer"
                    >
                      Clear Search & Status Filters
                    </button>
                  )}
                </div>
              </div>
            )}
          </div>
        </div>
      </div>

      {/* Professional Filter Modal */}
      {isFilterModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
          <div
            onClick={() => setIsFilterModalOpen(false)}
            className="absolute inset-0 bg-slate-900/40 backdrop-blur-xs cursor-pointer animate-fade-in"
          />
          <div className="relative w-full max-w-md bg-white rounded-3xl p-6 shadow-2xl border border-slate-100 space-y-5 z-10">
            <div className="flex items-center justify-between border-b border-slate-100 pb-3">
              <div className="flex items-center gap-2">
                <SlidersHorizontal className="h-5 w-5 text-[#E75B28]" />
                <h3 className="text-base font-bold text-slate-900">Filter Activities</h3>
              </div>
              <button
                onClick={() => setIsFilterModalOpen(false)}
                className="h-8 w-8 rounded-full hover:bg-slate-100 flex items-center justify-center text-slate-400 hover:text-slate-600 cursor-pointer"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <div className="space-y-4">
              {/* Search */}
              <div className="space-y-1.5">
                <label className="text-xs font-bold text-slate-600">Search Activity</label>
                <div className="relative border border-slate-200 rounded-xl px-3.5 py-2 flex items-center bg-slate-50">
                  <Search className="h-4 w-4 text-slate-400 shrink-0 mr-2" />
                  <input
                    type="text"
                    placeholder="Type activity name..."
                    value={activitySearchQuery}
                    onChange={(e) => setActivitySearchQuery(e.target.value)}
                    className="w-full bg-transparent text-xs font-semibold text-slate-800 focus:outline-none"
                  />
                  {activitySearchQuery && (
                    <button onClick={() => setActivitySearchQuery("")} className="text-slate-400 hover:text-slate-600">
                      <X className="h-3.5 w-3.5" />
                    </button>
                  )}
                </div>
              </div>

              {/* Status Pills */}
              <div className="space-y-1.5">
                <label className="text-xs font-bold text-slate-600">Activity Status</label>
                <div className="grid grid-cols-2 gap-2">
                  {(["ALL", "ONGOING", "COMPLETED"] as const).map((statusOpt) => (
                    <button
                      key={statusOpt}
                      onClick={() => setSelectedStatusFilter(statusOpt)}
                      className={`py-2 px-3 rounded-xl text-xs font-bold transition border cursor-pointer ${selectedStatusFilter === statusOpt
                        ? "bg-[#E75B28] border-[#E75B28] text-white shadow-2xs"
                        : "bg-slate-50 border-slate-200 text-slate-700 hover:bg-slate-100"
                        }`}
                    >
                      {statusOpt}
                    </button>
                  ))}
                </div>
              </div>
            </div>

            <div className="flex items-center gap-3 pt-2">
              <button
                onClick={() => {
                  setSelectedStatusFilter("ALL");
                  setActivitySearchQuery("");
                  handleSelectDate(undefined);
                }}
                className="flex-1 py-2.5 text-xs font-bold border border-slate-200 text-slate-600 hover:bg-slate-50 rounded-xl cursor-pointer"
              >
                Reset
              </button>
              <button
                onClick={() => setIsFilterModalOpen(false)}
                className="flex-1 py-2.5 text-xs font-bold bg-[#E75B28] text-white hover:bg-orange-700 rounded-xl cursor-pointer shadow-xs"
              >
                Apply Filters
              </button>
            </div>
          </div>
        </div>
      )}

      {/* All Interests Modal */}
      {isInterestsModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
          <div
            onClick={() => setIsInterestsModalOpen(false)}
            className="absolute inset-0 bg-slate-900/40 backdrop-blur-xs cursor-pointer animate-fade-in"
          />
          <div className="relative w-full max-w-md bg-white rounded-3xl p-6 shadow-2xl border border-slate-100 space-y-5 z-10">
            <div className="flex items-center justify-between border-b border-slate-100 pb-3">
              <div className="flex items-center gap-2">
                <h3 className="text-base font-bold text-slate-900">Community Interests</h3>
              </div>
              <button
                onClick={() => setIsInterestsModalOpen(false)}
                className="h-8 w-8 rounded-full hover:bg-slate-100 flex items-center justify-center text-slate-400 hover:text-slate-600 cursor-pointer"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <div className="flex flex-wrap gap-2 py-2 max-h-60 overflow-y-auto">
              {communityInterests.map((interest, idx) => (
                <span
                  key={idx}
                  className="inline-flex items-center px-3.5 py-1.5 rounded-full bg-orange-50 text-[#E75B28] text-xs font-bold border border-[#FEEBD9] shadow-2xs"
                >
                  #{interest}
                </span>
              ))}
            </div>

            <div className="pt-2">
              <button
                onClick={() => setIsInterestsModalOpen(false)}
                className="w-full py-2.5 text-xs font-bold bg-[#E75B28] text-white hover:bg-orange-700 rounded-xl cursor-pointer shadow-xs transition"
              >
                Close
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Guest Join Prompt Popup */}
      <JoinPromptPopup
        isOpen={isJoinPopupOpen}
        onClose={() => setIsJoinPopupOpen(false)}
        message={joinPopupMessage}
        onJoin={() => handleExternalRedirect(communityData?.dynamic_url || communityData?.invite_link)}
      />
    </div>
  );
};

export default CommunitiesDetails;
