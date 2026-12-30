export type CardType = "large" | "small" | "wide" | "tall";

export interface CommunityItem {
  id: number;
  name?: string;
  flock_name?: string;
  location: string;
  member_count?: number;
  participants_count?: number;
  cover_image_s3key?: string | null;
  description?: string;
  invite_link?: string;
  dynamic_url?: string;
  flock_id?: number | string;
  [key: string]: unknown;
}

export interface ActivityItem {
  id: number;
  name: string;
  campaign_location: string;
  flock_members_count?: number;
  joined_member_count?: number;
  title?: string;
  cover_image_s3key?: string;
  last_cover_image?: string | null;
  image?: string;
  invite_link?: string;
  dynamic_url?: string;
  flock_id?: number | string;
  activity_id?: number | string;
  status?: string;
  current_tab?: string;
  start_date_time?: string;
  start_date?: string;
  end_date_time?: string;
  end_date?: string;
  activity_date?: string;
  event_date?: string;
  date?: string;
  created_at?: string;
  cover_image?: string | string[];
  [key: string]: unknown;
}

// An interest on a community: either an object with a name or a plain string
export type InterestEntry = { name?: string } | string;

export interface CommunityDetailsData extends CommunityItem {
  interests?: InterestEntry[];
  custom_interests?: { child_interests?: InterestEntry[] };
  public_activities?: ActivityItem[];
  activities?: ActivityItem[];
  is_private?: boolean;
  visibility?: string;
}

// The community details endpoint can wrap the community in flock_details, result or data
export interface CommunityDetailsResponse extends CommunityDetailsData {
  flock_details?: CommunityDetailsData;
  result?: CommunityDetailsData;
  data?: CommunityDetailsData;
}

export interface ActivityDetailsData extends ActivityItem {
  activity_name?: string;
  description?: string;
  flock_name?: string;
  flock?: { id?: number | string; name?: string };
  price?: string | number;
  entry_fee?: string | number;
  is_private?: boolean;
  visibility?: string;
  max_participants?: number | string;
  max_size?: number | string | null;
  show_max_size?: boolean | null;
  ebd_date?: string;
}

// The activity details endpoint can wrap the activity in activity_details, result or data
export interface ActivityDetailsResponse extends ActivityDetailsData {
  activity_details?: ActivityDetailsData;
  result?: ActivityDetailsData;
  data?: ActivityDetailsData;
}
