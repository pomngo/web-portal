import { memo } from "react";
import { Icons } from "../../../../constants/icons";
import { images } from "../../../../constants/images";
import { ENDPOINTS } from "../../../../services/api/endpoints";
import { handleExternalRedirect } from "../../../../constants/urls";
import { getMemberCount, getLocation, getItemName } from "../../../../utils/dataHelper";

type NearbyCommunityProps = {
  community: {
    id: number;
    name?: string;
    location: string;
    description?: string;
    about?: string;
    member_count?: number;
    cover_image_s3key?: string | null;
    invite_link?: string;
    dynamic_url?: string;
    [key: string]: unknown;
  };
};

const NearbyCommunity = ({ community }: NearbyCommunityProps) => {
  const imageUrl = community.cover_image_s3key
    ? ENDPOINTS.BASE_URL.BASE_IMAGE_URL(community?.cover_image_s3key)
    : images.default_community_banner;

  const communityName = getItemName(community, "Community");
  const location = getLocation(community, "Pune");
  const members = getMemberCount(community);
  const description = (community?.description || community?.about || "").trim();

  return (
    <div className="group flex h-full gap-2 w-full cursor-pointer flex-col justify-between ">
      {/* Full Size Image on Card - Strictly Uniform */}
      <div className="relative h-28 sm:h-44 w-full shrink-0 overflow-hidden rounded-xl sm:rounded-2xl bg-slate-100">
        <img
          src={imageUrl}
          alt={communityName}
          loading="lazy"
          decoding="async"
          onError={(e) => {
            e.currentTarget.onerror = null;
            (e.target as HTMLImageElement).src = images.default_community_banner;
          }}
          className="h-full w-full object-cover rounded-xl sm:rounded-2xl transition-transform duration-500"
        />

      </div>

      {/* Content */}
      <div className="flex flex-1 flex-col justify-between overflow-hidden pt-1.5">
        <div>
          <div className="flex items-center gap-1.5 h-4.5 sm:h-5 mt-0.5">
            <h2
              className="line-clamp-1 text-xs sm:text-[14px] font-bold text-slate-800 transition-colors group-hover:text-btn01 leading-snug"
              title={communityName}
            >
              {communityName}
            </h2>
          </div>

          <p className="mt-0.5 line-clamp-2 text-[10px] sm:text-[11px] text-slate-500 leading-snug break-words h-7 sm:h-8">
            {description ? (description.length > 70 ? `${description.slice(0, 70)}...` : description) : "\u00A0"}
          </p>
        </div>

        <div className="flex items-center justify-between gap-1 pt-1 border-t border-slate-100/70 text-[10px] sm:text-[11px] text-slate-500 h-5 shrink-0">
          <p className="flex items-center gap-1 truncate max-w-[55%]">
            <Icons.map className="h-3 w-3 sm:h-[13px] sm:w-[13px] text-[#EF7F23] shrink-0" />
            <span className="truncate">{location}</span>
          </p>

          <p className="flex items-center gap-1 shrink-0">
            <Icons.users className="h-3 w-3 sm:h-[13px] sm:w-[13px] text-[#EF7F23] shrink-0" />
            <span>{members}</span>
          </p>
        </div>
      </div>

      {/* Button */}
      <button
        onClick={(e) => {
          e.preventDefault();
          e.stopPropagation();
          handleExternalRedirect(community?.dynamic_url || community?.invite_link);
        }}
        className="text-white from-btn02 to-btn01 bg-linear-to-tr to-75% font-semibold text-[11px] sm:text-xs h-7 sm:h-8 shrink-0 mt-1 w-full flex items-center justify-center cursor-pointer rounded-lg sm:rounded-xl px-2 transition-all duration-300 shadow-xs"
      >
        Join Now
      </button>
    </div>
  );
};

export default memo(NearbyCommunity);
