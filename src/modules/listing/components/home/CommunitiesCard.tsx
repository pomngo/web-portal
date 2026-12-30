import { memo } from "react";
import { Link } from "react-router-dom";
import type { CardType } from "../../../../types";
import { ENDPOINTS } from "../../../../services/api/endpoints";
import { images } from "../../../../constants/images";
import { handleExternalRedirect } from "../../../../constants/urls";
import { encodeId } from "../../../../utils/idEncoder";

type CommunitiesCardProps = {
  card: {
    id: number;
    name?: string;
    title?: string;
    description?: string | "";
    cover_image_s3key?: string | null;
    image?: string;
    type?: CardType;
    invite_link?: string;
    dynamic_url?: string;
  };
  index?: number;
  isUniform?: boolean;
};

const cardClasses = {
  1: `
    col-span-12
    md:col-span-6
    lg:col-span-4 lg:row-span-2
    h-[270px] sm:h-[355px] lg:h-[370px]
  `,

  2: `
    col-span-12
    md:col-span-6
    lg:col-span-3
    h-[270px] sm:h-[355px] lg:h-[170px]
  `,
  3: `
    col-span-12
    md:col-span-6
    lg:col-span-3
    h-[270px] sm:h-[355px] lg:h-[170px]
  `,

  5: `
    col-span-12
    md:col-span-6
    lg:col-span-6
    h-[270px] sm:h-[355px] lg:h-[170px]
  `,

  4: `
    col-span-12
    md:col-span-6
    lg:col-span-2 lg:row-span-2
    h-[270px] sm:h-[355px] lg:h-[370px]
  `,
};
const CommunitiesCard = ({ card, index = 1, isUniform = false }: CommunitiesCardProps) => {
  const classKey = ((index % 5) + 1) as 1 | 2 | 3 | 4 | 5;
  const classes = isUniform
    ? "col-span-12 md:col-span-6 lg:col-span-4 h-[270px] sm:h-[355px] lg:h-[370px]"
    : (cardClasses[classKey] ?? "");
  const description = card.description?.toString() ?? "";
  return (
    <Link
      to={`/communities/${encodeId(card.id)}/detail`}
      className={`group relative block w-full cursor-pointer overflow-hidden rounded-2xl sm:rounded-3xl border-2 border-white shadow-app-float transition-all duration-300 hover:z-auto ${classes} `}
    >
      <img
        src={
          card.cover_image_s3key
            ? ENDPOINTS.BASE_URL.BASE_IMAGE_URL(card.cover_image_s3key)
            : images.default_community_banner
        }
        alt={card.name || "FlocknGo Community"}
        loading="lazy"
        decoding="async"
        onError={(e) => {
          e.currentTarget.onerror = null;
          (e.target as HTMLImageElement).src = images.default_community_banner;
        }}
        className="absolute inset-0 h-full w-full object-cover object-center transition-transform duration-500"
      />
      {/* Overlay keeps text legible on any photo */}
      <div className="absolute inset-0 bg-linear-to-t from-black/50 via-black/40 to-black/10 transition-all duration-500" />

      {/* Content */}
      <div className="relative z-10 flex h-full items-end p-3 sm:p-6 text-white w-full">
        <div className="flex flex-col w-full">
          <div className="flex items-center gap-1.5 mb-1 sm:mb-2">
            <h3 className="text-sm sm:text-xl lg:text-2xl leading-tight font-semibold line-clamp-1">{card?.name || card?.title}</h3>
          </div>

          {description && (
            <p className="text-shadow-primary text-white/90 mb-2 sm:mb-4 max-w-64 text-[11px] sm:text-xs lg:text-sm line-clamp-2 break-words">
              {description.slice(0, 80).trim()}
              {description.length > 80 && "..."}
            </p>
          )}

          <button
            onClick={(e) => {
              e.preventDefault();
              e.stopPropagation();
              handleExternalRedirect(card?.dynamic_url || card?.invite_link);
            }}
            className="bg-app-brand hover:bg-app-brand-strong text-white cursor-pointer rounded-xl sm:rounded-2xl px-3 py-1.5 sm:px-5 sm:py-2.5 text-[10px] sm:text-xs lg:text-sm font-semibold transition-colors duration-300 w-fit"
          >
            Join Community
          </button>
        </div>
      </div>
    </Link>
  );
};

export default memo(CommunitiesCard);
