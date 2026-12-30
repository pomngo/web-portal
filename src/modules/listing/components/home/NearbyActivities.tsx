import { memo } from "react";
import dayjs from "dayjs";
import { Icons } from "../../../../constants/icons";
import { images } from "../../../../constants/images";
import { ENDPOINTS } from "../../../../services/api/endpoints";
import { handleExternalRedirect } from "../../../../constants/urls";
import { getMemberCount, getLocation, getItemName } from "../../../../utils/dataHelper";
import { formatTookPlaceOn } from "../../../../utils/activityTime";

type NearbyActivitiesProps = {
  activity: {
    id: number;
    name?: string;
    title?: string;
    description?: string;
    about?: string;
    campaign_location?: string;
    cover_image_s3key?: string;
    last_cover_image?: string | null;
    image?: string;
    flock_name?: string;
    community?: { name?: string };
    start_date?: string;
    start_date_time?: string;
    activity_date?: string;
    date?: string;
    price?: string | number;
    entry_fee?: string | number;
    flock_members_count?: number;
    joined_member_count?: number;
    is_inactive?: boolean;
    invite_link?: string;
    dynamic_url?: string;
    flock?: { id?: number | string; name?: string };
    [key: string]: unknown;
  };
  // FLOC-2680: a past activity shows "Took place on <date>" and a View link instead of Join.
  past?: boolean;
};

const NearbyActivities = ({ activity, past = false }: NearbyActivitiesProps) => {
  const isInactive = activity?.is_inactive === true;
  const imageUrl = activity?.last_cover_image
    ? ENDPOINTS.BASE_URL.BASE_IMAGE_URL(activity.last_cover_image)
    : activity?.cover_image_s3key
      ? ENDPOINTS.BASE_URL.BASE_IMAGE_URL(activity.cover_image_s3key)
      : activity?.image || images.default_community_banner;

  const activityName = getItemName(activity, "Community Activity");
  const location = getLocation(activity, "Location N/A");
  const members = getMemberCount(activity);
  const description = (activity?.description || activity?.about || "").trim();
  const communityName = activity?.flock_name || activity?.flock?.name;

  const dateStr = activity?.start_date_time || activity?.start_date || activity?.activity_date || activity?.date;
  const formattedDate = !past && dateStr && dayjs(dateStr).isValid() ? dayjs(dateStr).format("D MMM") : null;
  const tookPlaceOn = past ? formatTookPlaceOn(activity) : null;
  const rawPrice = activity?.price ?? activity?.entry_fee;
  const priceDisplay = past
    ? null
    : rawPrice && !isNaN(Number(rawPrice)) && Number(rawPrice) > 0
      ? `₹${rawPrice}`
      : typeof rawPrice === "string" && !rawPrice.toLowerCase().includes("free") && rawPrice.trim() !== "" && rawPrice !== "0"
        ? rawPrice
        : null;

  return (
    <div className="group flex h-full gap-2 w-full cursor-pointer flex-col justify-between rounded-2xl sm:rounded-3xl border-2 border-white bg-white p-2 sm:p-3 shadow-app-float">
      {/* Full Size Image on Card - Strictly Uniform Fixed Height & Width */}
      <div className="relative h-28 sm:h-40 w-full shrink-0 overflow-hidden rounded-xl sm:rounded-2xl bg-app-bg">
        <img
          src={imageUrl}
          alt={activityName}
          loading="lazy"
          decoding="async"
          onError={(e) => {
            e.currentTarget.onerror = null;
            (e.target as HTMLImageElement).src = images.default_community_banner;
          }}
          className="h-full w-full object-cover rounded-xl sm:rounded-2xl transition-transform duration-500"
        />

        {/* Floating Badges */}
        {formattedDate && (
          <div className="absolute top-2 left-2 z-10 rounded-full bg-white/90 backdrop-blur-md px-2 sm:px-2.5 py-0.5 text-[9px] sm:text-[11px] font-semibold text-app-ink">
            {formattedDate}
          </div>
        )}

        {priceDisplay && (
          <div className="absolute top-2 right-2 z-10 rounded-full px-2 sm:px-2.5 py-0.5 text-[9px] sm:text-[11px] font-semibold bg-white/90 backdrop-blur-md text-app-ink">
            {priceDisplay}
          </div>
        )}
      </div>

      {/* Content */}
      <div className="flex flex-1 flex-col justify-between overflow-hidden pt-1.5">
        <div>
          <span className="text-[10px] sm:text-xs font-semibold text-app-link truncate block max-w-full leading-none h-3">
            {communityName || "\u00A0"}
          </span>

          <h2
            className="line-clamp-1 text-xs sm:text-[14px] font-semibold text-app-ink transition-colors group-hover:text-app-link leading-snug h-4.5 sm:h-5 mt-0.5"
            title={activityName}
          >
            {activityName}
          </h2>

          <p className="mt-0.5 line-clamp-2 text-[10px] sm:text-xs text-app-muted leading-snug break-words h-7 sm:h-8">
            {description ? (description.length > 70 ? `${description.slice(0, 70)}...` : description) : "\u00A0"}
          </p>
        </div>

        <div className="flex items-center justify-between gap-1 pt-1 border-t border-app-line/70 text-[10px] sm:text-xs text-app-muted h-5 shrink-0">
          <p className="flex items-center gap-1 truncate max-w-[55%]">
            <Icons.map className="h-3 w-3 sm:h-[13px] sm:w-[13px] text-app-brand shrink-0" />
            <span className="truncate">{location}</span>
          </p>

          <p className="flex items-center gap-1 shrink-0">
            <Icons.users className="h-3 w-3 sm:h-[13px] sm:w-[13px] text-app-brand shrink-0" />
            <span>{members}</span>
          </p>
        </div>
      </div>

      {/* Button: a past activity can only be viewed (the whole card links to its page) */}
      {past ? (
        <>
          <p className="mt-1 truncate text-[10px] font-medium text-app-muted sm:text-xs">{tookPlaceOn || "\u00A0"}</p>
          <span className="flex h-8 w-full shrink-0 items-center justify-center rounded-xl border border-app-line bg-white px-2 text-[11px] font-semibold text-app-ink transition-colors group-hover:border-app-brand group-hover:text-app-link sm:h-10 sm:rounded-2xl sm:text-sm">
            View
          </span>
        </>
      ) : (
        <button
          onClick={(e) => {
            e.preventDefault();
            e.stopPropagation();
            if (!isInactive) {
              handleExternalRedirect(activity?.dynamic_url || activity?.invite_link);
            }
          }}
          disabled={isInactive}
          className={`font-semibold text-[11px] sm:text-sm h-8 sm:h-10 shrink-0 mt-1 w-full flex items-center justify-center rounded-xl sm:rounded-2xl px-2 transition-colors ${
            isInactive
              ? "bg-app-disabled text-app-disabled-ink cursor-default"
              : "text-white bg-app-brand hover:bg-app-brand-strong cursor-pointer"
          }`}
        >
          {isInactive ? "View Details" : "Join Now"}
        </button>
      )}
    </div>
  );
};

export default memo(NearbyActivities);
