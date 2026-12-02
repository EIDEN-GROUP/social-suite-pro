export type Platform = "instagram" | "tiktok" | "facebook" | "twitter" | "linkedin";
export type PostType = "post" | "reel" | "story" | "carousel";
export type ApprovalStatus = "pending" | "approved" | "rejected" | "posted";

export interface Company {
  id: string;
  slug: string;
  name: string;
  accent_color: string;
  logo_url: string | null;
  bio: string | null;
  username: string | null;
  profile_pic_url: string | null;
  followers: string | null;
  following: number | null;
  link: string | null;
  category: string | null;
  cover_url: string | null;
  organization_id?: string | null;
  /** Set when the client is archived: its review room closes and frees a plan slot. */
  archived_at?: string | null;
  /** Only ever present on the admin side - never returned to clients. */
  client_password?: string;
}

export interface Post {
  id: string;
  company_id: string;
  platform: Platform;
  post_type: PostType;
  media_url: string | null;
  media_type: string | null;
  /** Additional media URLs for carousel posts. */
  extra_media: string[];
  caption: string | null;
  position: number;
  status: ApprovalStatus;
  client_comment: string | null;
  decided_at: string | null;
  /** Two-step approval: when a teammate cleared the post for the client. */
  team_approved_at?: string | null;
  team_approved_by?: string | null;
  scheduled_at: string | null;
  /** Live URL set by admin after approval - transitions post to "posted". */
  post_url: string | null;
  /** When the post was marked as posted. */
  posted_at: string | null;
  created_at: string;
  /** Bumped whenever the client-visible content changes (invalidates approval). */
  content_version?: number;
  /** The content version the client approved. */
  approved_content_version?: number | null;
  /** Mirror of the publishing job state (ready/scheduled/processing/published/...). */
  publish_state?: string | null;
}

export interface Highlight {
  id: string;
  company_id: string;
  label: string | null;
  emoji: string | null;
  image: string | null;
  position: number;
  created_at: string;
}

export const PLATFORMS: { id: Platform; label: string }[] = [
  { id: "instagram", label: "Instagram" },
  { id: "tiktok", label: "TikTok" },
  { id: "facebook", label: "Facebook" },
  { id: "twitter", label: "X" },
  { id: "linkedin", label: "LinkedIn" },
];

export const POST_TYPES: { id: PostType; label: string }[] = [
  { id: "post", label: "Post" },
  { id: "reel", label: "Reel" },
  { id: "story", label: "Story" },
  { id: "carousel", label: "Carousel" },
];
