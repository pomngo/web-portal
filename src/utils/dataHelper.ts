/**
 * Data normalization helper utilities for web portal API payloads.
 * Solves data inconsistencies across detail views and listing cards.
 */

/**
 * Loose shape of a community or activity payload as read by these helpers.
 * Every field is optional because the backend endpoints are not consistent.
 */
export interface ApiItem {
  location?: string;
  campaign_location?: string;
  flock_location?: string;
  city?: string;
  address?: string;
  name?: string;
  title?: string;
  activity_name?: string;
  flock_name?: string;
  last_cover_image?: string | null;
  cover_image_s3key?: string | null;
  cover_image?: string | string[];
  image?: string;
  banner?: string;
  s3_key?: string;
  [key: string]: unknown;
}

/** The fields of an activity payload that say how many people may join. */
export interface MaxParticipantsSource {
  max_participants?: number | string | null;
  max_size?: number | string | null;
  show_max_size?: boolean | null;
}

/**
 * What the "Max Participants" card shows: the limit, "Unlimited", or null when the organiser chose to hide the
 * limit (show_max_size false; the server then also blanks max_size). null means the card is not shown at all.
 */
export const getMaxParticipantsDisplay = (
  outer: MaxParticipantsSource | null | undefined,
  inner: MaxParticipantsSource | null | undefined
): string | number | null => {
  if (outer?.show_max_size === false || inner?.show_max_size === false) return null;
  const raw = outer?.max_participants ?? inner?.max_participants ?? outer?.max_size ?? inner?.max_size;
  const isUnlimited =
    !raw ||
    Number(raw) >= 99999 ||
    String(raw).trim() === "999999" ||
    String(raw).toLowerCase() === "open to all";
  return isUnlimited ? "Unlimited" : raw;
};

/**
 * Safely extracts total member / participant count from any community or activity payload.
 * Handles all backend property variants (numbers, numeric strings, or member arrays).
 */
export const getMemberCount = (item: ApiItem | null | undefined): number => {
  if (!item || typeof item !== "object") return 0;

  // Candidate numeric property keys across all backend endpoints
  const candidateKeys = [
    "participants_count",
    "members_count",
    "member_count",
    "joined_member_count",
    "joined_members_count",
    "flock_members_count",
    "total_members",
    "total_participants",
    "participant_count",
    "users_count",
  ];

  for (const key of candidateKeys) {
    if (key in item && item[key] !== null && item[key] !== undefined) {
      const val = Number(item[key]);
      if (!isNaN(val) && val >= 0) return val;
    }
  }

  // Candidate array keys if backend returns arrays of member objects
  const arrayKeys = ["members", "participants", "joined_members", "users", "flock_members"];
  for (const key of arrayKeys) {
    if (Array.isArray(item[key])) {
      return item[key].length;
    }
  }

  return 0;
};

/**
 * Safely extracts location string from community or activity object.
 */
export const getLocation = (item: ApiItem | null | undefined, fallback = "Location N/A"): string => {
  if (!item || typeof item !== "object") return fallback;
  return (
    item.location ||
    item.campaign_location ||
    item.flock_location ||
    item.city ||
    item.address ||
    fallback
  );
};

/**
 * Safely extracts title/name string from community or activity object.
 */
export const getItemName = (item: ApiItem | null | undefined, fallback = "Community Item"): string => {
  if (!item || typeof item !== "object") return fallback;
  return (
    item.name ||
    item.title ||
    item.activity_name ||
    item.flock_name ||
    fallback
  );
};

/**
 * Safely extracts image URL or S3 key from community or activity object.
 */
export const getImageUrl = (item: ApiItem | null | undefined, getS3Url?: (key: string) => string): string | undefined => {
  if (!item || typeof item !== "object") return undefined;

  const key =
    item.last_cover_image ||
    item.cover_image_s3key ||
    (Array.isArray(item.cover_image) ? item.cover_image[0] : item.cover_image) ||
    item.image ||
    item.banner ||
    item.s3_key;

  if (!key) return undefined;
  if (typeof key === "string" && (key.startsWith("http://") || key.startsWith("https://"))) {
    return key;
  }
  if (typeof key === "string" && getS3Url) {
    return getS3Url(key);
  }
  return undefined;
};
