import { useState } from "react";
import type { AxiosError } from "axios";
import dayjs from "dayjs";
import { useParams, Link, useNavigate } from "react-router-dom";
import {
  ChevronLeft,
  Search,
  Users,
  MapPin,
  Clock,
  Megaphone,
  BarChart3,
  Plus,
  Link as LinkIcon,
} from "lucide-react";
import DetailsTopNav from "../../components/DetailsTopNav";
import ActivityDetailsLoader from "../../../../components/common/ActivityDetailsLoader";
import ErrorState from "../../../../components/common/ErrorState";
import SEOHead from "../../../../components/common/SEOHead";
import { useActivityDetails } from "../../../../hooks/useActivitiesQuery";
import JoinPromptPopup from "../../components/common/JoinPromptPopup";
import { ENDPOINTS } from "../../../../services/api/endpoints";
import { images } from "../../../../constants/images";
import { handleExternalRedirect, SITE_URL } from "../../../../constants/urls";
import { encodeId, decodeId } from "../../../../utils/idEncoder";
import { getMemberCount, getLocation, getItemName, getMaxParticipantsDisplay } from "../../../../utils/dataHelper";
import { hasActivityEnded } from "../../../../utils/activityTime";

const ActivitiesDetails = () => {
  const { id } = useParams();
  const activityId = decodeId(id);
  const navigate = useNavigate();

  const [isJoinPopupOpen, setIsJoinPopupOpen] = useState(false);
  const [joinPopupMessage, setJoinPopupMessage] = useState("");
  const [coverAspect, setCoverAspect] = useState<"vertical" | "horizontal" | null>(null);
  const [isDescExpanded, setIsDescExpanded] = useState(false);

  const handleActionClick = (label: string) => {
    setJoinPopupMessage(`Join us first then you can see ${label.toLowerCase()} and all things`);
    setIsJoinPopupOpen(true);
  };

  const handleBack = () => {
    if (window.history.length > 1) {
      navigate(-1);
    } else {
      navigate("/activities");
    }
  };

  const {
    data: selected_activities,
    isLoading: selected_activities_loading,
    error,
    refetch,
  } = useActivityDetails(activityId);

  const actData = selected_activities?.activity_details || selected_activities?.result || selected_activities?.data || selected_activities;
  const actName = actData?.name || actData?.title || actData?.activity_name || getItemName(actData, "Community Activity");
  const communityName = selected_activities?.flock_name || actData?.flock_name || actData?.flock?.name || "Community";
  const communityId = selected_activities?.flock_id || actData?.flock_id || actData?.flock?.id;
  const actDesc =
    actData?.description ||
    "Join us for an exciting local community activity. Connect with members and enjoy the experience!";
  const MAX_DESC_CHARS = 240;
  const isLongDesc = actDesc.length > MAX_DESC_CHARS;
  const displayDesc = isDescExpanded || !isLongDesc ? actDesc : `${actDesc.slice(0, MAX_DESC_CHARS).trim()}...`;
  const actLocation = getLocation(actData, "Location N/A");
  // FLOC-2680: an activity that is over cannot be joined, so it shows "This activity has ended" instead of Join.
  const hasEnded = hasActivityEnded({
    start_date_time: selected_activities?.start_date_time ?? actData?.start_date_time,
    start_date: selected_activities?.start_date ?? actData?.start_date,
    end_date_time: selected_activities?.end_date_time ?? actData?.end_date_time,
    end_date: selected_activities?.end_date ?? actData?.end_date,
  });
  const actJoinedCount = getMemberCount(actData);

  const rawPrice = actData?.price ?? actData?.entry_fee;
  const priceDisplay =
    rawPrice && !isNaN(Number(rawPrice)) && Number(rawPrice) > 0
      ? `₹${rawPrice}`
      : typeof rawPrice === "string" && !rawPrice.toLowerCase().includes("free") && rawPrice.trim() !== "" && rawPrice !== "0"
        ? rawPrice
        : null;

  const coverImageUrl =
    selected_activities?.cover_image?.[0] ||
    (selected_activities?.last_cover_image
      ? ENDPOINTS.BASE_URL.BASE_IMAGE_URL(selected_activities.last_cover_image)
      : undefined);

  if (selected_activities_loading) {
    return <ActivityDetailsLoader />;
  }

  if (error && !selected_activities) {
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
            title="Activity Not Found | FlocknGo Events"
            description="This activity may have been deleted, or the link you followed might be incorrect."
            robots="noindex, nofollow"
          />
          <DetailsTopNav />
          <div className="flex min-h-[70vh] flex-col items-center justify-center bg-[#FFF6EE] p-6">
            <div className="animate-fade-in mx-auto my-12 flex max-w-md flex-col items-center justify-center rounded-3xl border border-[#FEEBD9] bg-white p-8 text-center shadow-xs">
              <div className="mb-6 flex h-16 w-16 items-center justify-center rounded-full bg-orange-50 text-[#E75B28]">
                <Search size={32} />
              </div>
              <h3 className="mb-2 text-xl font-bold text-slate-800">Activity Not Found</h3>
              <p className="mb-8 max-w-xs text-sm leading-relaxed text-slate-500">
                This activity may have been deleted, or the URL link you followed might be incorrect.
              </p>
              <Link
                to="/activities"
                className="from-btn02 to-btn01 bg-linear-to-tr to-75% flex cursor-pointer items-center gap-2 rounded-2xl px-6 py-3 font-semibold text-white shadow-md transition-all duration-300"
              >
                Go to Activities
              </Link>
            </div>
          </div>
        </>
      );
    }

    return (
      <div className="flex min-h-screen items-center justify-center bg-slate-50 p-6">
        <ErrorState title="Activity Details Unavailable" message={errorMsg} onRetry={refetch} />
      </div>
    );
  }

  // Quick Action Buttons for Activity Details (Updates, Polls, Chat)
  const activityQuickActions = [
    {
      icon: <Megaphone className="h-5 w-5" />,
      label: "Updates",
    },
    {
      icon: <BarChart3 className="h-5 w-5" />,
      label: "Polls",
    }
  ];

  const isDraftOrPrivate =
    (actData?.status || "").toLowerCase() === "draft" ||
    actData?.is_private === true ||
    actData?.visibility === "private" ||
    (selected_activities?.status || "").toLowerCase() === "draft" ||
    selected_activities?.is_private === true;

  const eventCanonicalPath = `/communities/${encodeId(selected_activities?.flock_id || communityId || 1)}/activities/${encodeId(activityId)}/detail`;
  const eventSeoTitle = `${actName} in ${actLocation} | FlocknGo`;
  const eventSeoDesc = `${actName} in ${actLocation} by ${communityName}. ${actDesc.slice(0, 130).trim()}... Explore schedule, venue details, and participation info on FlocknGo.`;

  // null when the organiser hid the limit: the card is then left out (FLOC-2599).
  const maxParticipantsDisplay = getMaxParticipantsDisplay(selected_activities, actData);

  return (
    <div className="min-h-screen text-slate-800 flex flex-col font-sans pb-24 bg-[#F8FAFC]">
      <SEOHead
        title={eventSeoTitle}
        description={eventSeoDesc}
        canonicalPath={eventCanonicalPath}
        domain="events"
        ogImage={coverImageUrl}
        robots={isDraftOrPrivate ? "noindex, nofollow" : undefined}
        schemaType="Event"
        schemaData={{
          name: actName,
          description: actDesc,
          location: actLocation,
          city: actLocation,
          startDate: selected_activities?.start_date || selected_activities?.created_at || actData?.start_date || actData?.created_at,
          endDate: selected_activities?.end_date || actData?.end_date,
          price: actData?.price || actData?.entry_fee || "0",
          organizerName: communityName || "FlocknGo Events",
          eventUrl: `${SITE_URL}${eventCanonicalPath}`,
        }}
      />
      {/* Top Header Navbar */}
      {/* <DetailsTopNav /> */}

      {/* MOBILE FULL WIDTH COVER BANNER WITH INSIDE OVERLAY BACK BUTTON (< lg) */}
      <div className="relative flex items-center justify-center w-full h-64 sm:h-80 overflow-hidden bg-slate-900/10 lg:hidden">
        {/* Ambient Blur Backdrop */}
        <img
          src={coverImageUrl || images.default_community_banner}
          alt=""
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 h-full w-full object-cover blur-2xl opacity-40 scale-125 select-none"
        />
        <div className="pointer-events-none absolute inset-0 bg-gradient-to-b from-black/50 via-transparent to-black/30" />

        {/* Back Arrow Overlay inside banner */}
        <div className="absolute top-4 left-4 z-20">
          <button
            onClick={handleBack}
            className="p-2 bg-black/40 hover:bg-black/60 backdrop-blur-md rounded-full transition cursor-pointer text-white shadow-md"
            title="Back"
          >
            <ChevronLeft className="h-5 w-5 stroke-[2.5]" />
          </button>
        </div>

        {/* Main Cover Image */}
        <img
          src={coverImageUrl || images.default_community_banner}
          alt={actName}
          onLoad={(e) => {
            const { naturalWidth, naturalHeight } = e.currentTarget;
            setCoverAspect(naturalHeight > naturalWidth ? "vertical" : "horizontal");
          }}
          className={`relative z-10 transition-all duration-300 ${
            coverAspect === "vertical"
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

      {/* Hero Section Container for DESKTOP (Soft warm peach background #FFF6EE) */}
      <div className="hidden lg:block bg-[#FFF6EE] border-b border-[#FEEBD9] py-6 sm:py-8 px-4 sm:px-6 md:px-8 lg:px-12 xl:px-16">
        <div className="max-w-[1440px] mx-auto space-y-6">
          {/* Desktop Breadcrumbs & Back Row */}
          <div className="flex items-center justify-between">
            <nav aria-label="Breadcrumb" className="flex items-center gap-2 text-xs sm:text-sm text-slate-500 font-medium">
              <Link to="/" className="hover:text-btn01 transition">Home</Link>
              <span>/</span>
              <Link to="/activities" className="hover:text-btn01 transition">Activities</Link>
              {communityName && (
                <>
                  <span>/</span>
                  {communityId ? (
                    <Link to={`/communities/${encodeId(communityId)}/detail`} className="hover:text-btn01 transition truncate max-w-[180px]">
                      {communityName}
                    </Link>
                  ) : (
                    <span className="truncate max-w-[180px]">{communityName}</span>
                  )}
                </>
              )}
              <span>/</span>
              <span className="text-slate-800 font-semibold truncate max-w-[240px]">{actName}</span>
            </nav>

            <button
              onClick={handleBack}
              className="h-9 px-3.5 rounded-full bg-[#EFECE8] hover:bg-[#E2DFDA] flex items-center gap-1 text-xs font-semibold text-slate-700 transition cursor-pointer"
              title="Back"
            >
              <ChevronLeft className="h-4 w-4 stroke-[2.5]" />
              <span>Back</span>
            </button>
          </div>

          {/* Desktop Hero Grid (Left Cover Image, Right Info Details) */}
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-center">
            {/* Left Cover Image */}
            <div className="lg:col-span-6 xl:col-span-6">
              <div className="relative flex items-center justify-center rounded-[28px] overflow-hidden shadow-sm aspect-[1.4] sm:aspect-[1.5] w-full bg-slate-900/5">
                {/* Ambient Blur Backdrop */}
                <img
                  src={coverImageUrl || images.default_community_banner}
                  alt=""
                  aria-hidden="true"
                  className="pointer-events-none absolute inset-0 h-full w-full object-cover blur-2xl opacity-40 scale-125 select-none"
                />
                <div className="pointer-events-none absolute inset-0 bg-black/5" />

                <img
                  src={coverImageUrl || images.default_community_banner}
                  alt={actName}
                  onLoad={(e) => {
                    const { naturalWidth, naturalHeight } = e.currentTarget;
                    setCoverAspect(naturalHeight > naturalWidth ? "vertical" : "horizontal");
                  }}
                  className={`relative z-10 transition-all duration-300 drop-shadow-sm ${
                    coverAspect === "vertical"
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
              {/* Community Name Context Badge Link & Price Tag */}
              <div className="flex flex-wrap items-center gap-2">
                {communityName && (
                  <div className="flex items-center gap-2 text-xs font-bold text-[#E75B28] bg-orange-50/90 px-3 py-1 rounded-full w-fit border border-[#FEEBD9]">
                    <Users className="h-3.5 w-3.5 shrink-0 text-[#E75B28]" />
                    {communityId ? (
                      <Link to={`/communities/${encodeId(communityId)}/detail`} className="hover:underline flex items-center gap-1">
                        <span className="font-extrabold text-[#E75B28]">{communityName}</span>
                      </Link>
                    ) : (
                      <span>{communityName}</span>
                    )}
                  </div>
                )}
                {priceDisplay && (
                  <span className="text-xs font-bold px-2.5 py-0.5 rounded-full bg-emerald-50 text-emerald-700 border border-emerald-200">
                    {priceDisplay}
                  </span>
                )}
              </div>

              {/* Title */}
              <h1 className="text-3xl sm:text-4xl lg:text-4xl font-extrabold text-[#222222] tracking-tight leading-tight">
                {actName}
              </h1>

              {/* Description with Expand/Collapse Text Protection */}
              <div className="space-y-1.5 max-w-xl">
                <p className="text-[#555555] text-sm sm:text-base font-medium leading-relaxed break-words">
                  {displayDesc}
                </p>
                {isLongDesc && (
                  <button
                    onClick={() => setIsDescExpanded(!isDescExpanded)}
                    className="text-[#E75B28] text-xs sm:text-sm font-bold hover:underline cursor-pointer transition inline-block pt-0.5"
                  >
                    {isDescExpanded ? "Show less" : "Read more"}
                  </button>
                )}
              </div>

              {/* Activity Metadata Rows */}
              <div className="space-y-3 pt-3 text-sm font-semibold text-[#444444] border-t border-slate-100/60">
                {/* Location */}
                <div className="flex items-center gap-2 text-slate-700">
                  <MapPin className="h-4.5 w-4.5 text-[#E75B28] shrink-0" />
                  <span>{actLocation}</span>
                </div>

                {/* Timing */}
                <div className="flex items-center gap-2 text-slate-700">
                  <Clock className="h-4.5 w-4.5 text-[#E75B28] shrink-0" />
                  <span>
                    {selected_activities?.end_date_time
                      ? dayjs(selected_activities.end_date_time).format("ddd D MMM YYYY, h:mm A")
                      : selected_activities?.end_date
                        ? dayjs(selected_activities.end_date).format("D ddd, MMM YYYY")
                        : dayjs(selected_activities?.created_at).format("D ddd, MMM YYYY")}
                  </span>
                </div>

                {/* Members */}
                <div className="flex items-center gap-2 text-slate-700">
                  <Users className="h-4.5 w-4.5 text-[#E75B28] shrink-0" />
                  <button
                    onClick={() => handleActionClick("Members")}
                    className="underline underline-offset-4 cursor-pointer hover:text-[#E75B28] transition"
                  >
                    {actJoinedCount} Members Joined
                  </button>
                </div>
              </div>

              {/* Action Buttons Row */}
              <div className="flex justify-between items-center gap-4 pt-4">
                {hasEnded ? (
                  <button
                    type="button"
                    disabled
                    className="bg-slate-100 text-slate-500 font-bold text-sm px-6 py-3 rounded-2xl cursor-not-allowed"
                  >
                    This activity has ended
                  </button>
                ) : (
                  <button
                    onClick={() => handleActionClick("Join Activity")}
                    className="from-btn02 to-btn01 bg-linear-to-tr to-75% text-white font-bold text-sm px-6 py-3 rounded-2xl shadow-md transition-all duration-300 cursor-pointer flex items-center gap-2"
                  >
                    <Plus className="h-4 w-4 stroke-[3]" />
                    <span>Join Activity</span>
                  </button>
                )}

                <div className="flex items-center gap-3">
                  {activityQuickActions.map((item) => (
                    <button
                      key={item.label}
                      onClick={() => handleActionClick(item.label)}
                      className="transition-all duration-200 cursor-pointer"
                      title={item.label}
                    >
                      <div className="flex flex-col justify-center items-center gap-1 px-2 py-1">
                        {item.icon}
                        <span className="text-xs font-medium text-[#555555]">
                          {item?.label}
                        </span>
                      </div>
                    </button>
                  ))}
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* MOBILE INFO & METADATA SECTION (< lg) */}
      <div className="lg:hidden px-4 py-5 space-y-4 bg-white border-b border-slate-100">
        <div className="flex flex-wrap items-center gap-2">
          {communityName && (
            <div className="flex items-center gap-1.5 text-xs font-bold text-[#E75B28] bg-orange-50/90 px-2.5 py-0.5 rounded-full border border-[#FEEBD9]">
              <Users className="h-3 w-3 shrink-0 text-[#E75B28]" />
              {communityId ? (
                <Link to={`/communities/${encodeId(communityId)}/detail`} className="hover:underline">
                  <span className="font-bold text-[#E75B28]">{communityName}</span>
                </Link>
              ) : (
                <span>{communityName}</span>
              )}
            </div>
          )}
          {priceDisplay && (
            <span className="text-xs font-bold px-2.5 py-0.5 rounded-full bg-emerald-50 text-emerald-700 border border-emerald-200">
              {priceDisplay}
            </span>
          )}
        </div>

        <h1 className="text-2xl font-bold text-[#222222] tracking-tight">{actName}</h1>

        <div className="space-y-1">
          <p className="text-slate-600 text-xs leading-relaxed break-words">{displayDesc}</p>
          {isLongDesc && (
            <button
              onClick={() => setIsDescExpanded(!isDescExpanded)}
              className="text-[#E75B28] text-xs font-bold hover:underline cursor-pointer transition inline-block pt-0.5"
            >
              {isDescExpanded ? "Show less" : "Read more"}
            </button>
          )}
        </div>

        <div className="space-y-2 pt-2 text-xs font-semibold text-slate-700 border-t border-slate-100">
          <div className="flex items-center gap-2">
            <MapPin className="h-4 w-4 text-[#E75B28] shrink-0" />
            <span>{actLocation}</span>
          </div>

          <div className="flex items-center gap-2">
            <Clock className="h-4 w-4 text-[#E75B28] shrink-0" />
            <span>
              {selected_activities?.end_date_time
                ? dayjs(selected_activities.end_date_time).format("D ddd, MMM YYYY")
                : dayjs(selected_activities?.created_at).format("D ddd, MMM YYYY")}
            </span>
          </div>

          <div className="flex items-center gap-2">
            <Users className="h-4 w-4 text-[#E75B28] shrink-0" />
            <button onClick={() => handleActionClick("Members")} className="underline">
              {actJoinedCount} Members Joined
            </button>
          </div>
        </div>

        {/* Action Buttons for Mobile (< lg) */}
        <div className="flex items-center gap-3 pt-3 border-t border-slate-100">
          {hasEnded ? (
            <button
              type="button"
              disabled
              className="bg-slate-100 text-slate-500 font-bold text-xs flex-1 py-3 rounded-2xl cursor-not-allowed text-center"
            >
              This activity has ended
            </button>
          ) : (
            <button
              onClick={() => handleActionClick("Join Activity")}
              className="from-btn02 to-btn01 bg-linear-to-tr to-75% text-white font-bold text-xs flex-1 py-3 rounded-2xl shadow-md cursor-pointer text-center"
            >
              Join Activity
            </button>
          )}
          {activityQuickActions.map((item) => (
            <button
              key={item.label}
              onClick={() => handleActionClick(item.label)}
              className="flex flex-col items-center justify-center p-2.5 rounded-2xl bg-slate-50 shadow-2xs transition cursor-pointer border border-[#FEEBD9]"
              title={item.label}
            >
              {item.icon}
            </button>
          ))}
        </div>
      </div>

      {/* Activity Highlights / Metrics Section */}
      <div className="max-w-[1440px] mx-auto px-4 py-8 sm:px-6 md:px-8 lg:px-12 xl:px-16 w-full space-y-6">
        <h3 className="text-lg font-semibold text-primary-dark">
          Activity Highlights
        </h3>

        <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-4 gap-5">
          {maxParticipantsDisplay !== null && (
            <div className="bg-white rounded-2xl p-5 border border-slate-100 shadow-2xs flex items-center gap-4">
              <div className="p-3 rounded-xl bg-orange-50 text-[#E75B28]">
                <Users className="h-5 w-5" />
              </div>
              <div>
                <span className="text-slate-400 text-xs font-semibold block">Max Participants</span>
                <p className="font-bold text-slate-800 text-sm sm:text-base mt-0.5">
                  {maxParticipantsDisplay}
                </p>
              </div>
            </div>
          )}

          <div className="bg-white rounded-2xl p-5 border border-slate-100 shadow-2xs flex items-center gap-4">
            <div className="p-3 rounded-xl bg-orange-50 text-[#E75B28]">
              <Clock className="h-5 w-5" />
            </div>
            <div>
              <span className="text-slate-400 text-xs font-semibold block">Last Date to Join</span>
              <p className="font-bold text-slate-800 text-sm sm:text-base mt-0.5">
                {selected_activities?.ebd_date
                  ? dayjs(selected_activities.ebd_date).format("D MMM YYYY")
                  : "N/A"}
              </p>
            </div>
          </div>

          <div className="bg-white rounded-2xl p-5 border border-slate-100 shadow-2xs flex items-center gap-4">
            <div className="p-3 rounded-xl bg-orange-50 text-[#E75B28]">
              <Clock className="h-5 w-5" />
            </div>
            <div>
              <span className="text-slate-400 text-xs font-semibold block">Activity Timing</span>
              <p className="font-bold text-slate-800 text-sm sm:text-base mt-0.5">
                {selected_activities?.end_date_time
                  ? dayjs(selected_activities.end_date_time).format("D MMM, h:mm A")
                  : selected_activities?.end_date
                    ? dayjs(selected_activities.end_date).format("D MMM YYYY")
                    : "TBD"}
              </p>
            </div>
          </div>

          <div className="bg-white rounded-2xl p-5 border border-slate-100 shadow-2xs flex items-center gap-4">
            <div className="p-3 rounded-xl bg-orange-50 text-[#E75B28]">
              <LinkIcon className="h-5 w-5" />
            </div>
            <div>
              <span className="text-slate-400 text-xs font-semibold block">Community Links</span>
              <button
                onClick={() => handleActionClick("Social Links")}
                className="font-bold text-xs sm:text-sm text-slate-800 underline underline-offset-2 hover:text-[#E75B28] transition mt-0.5 cursor-pointer block"
              >
                Social Links
              </button>
            </div>
          </div>
        </div>
      </div>

      {/* Guest Join Prompt Popup */}
      <JoinPromptPopup
        isOpen={isJoinPopupOpen}
        onClose={() => setIsJoinPopupOpen(false)}
        message={joinPopupMessage}
        onJoin={() => handleExternalRedirect(actData?.dynamic_url || actData?.invite_link)}
      />
    </div>
  );
};

export default ActivitiesDetails;
