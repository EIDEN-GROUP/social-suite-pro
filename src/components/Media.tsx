import type { Post, PostType } from "@/lib/types";
import { useL, type Locale } from "@/lib/i18n";

/** Post format as the client reads it ("post" stays the raw value in English). */
export function postTypeLabel(type: PostType | string, locale: Locale): string {
  if (locale !== "fr") return type;
  const fr: Record<string, string> = {
    post: "publication",
    carousel: "carrousel",
    reel: "reel",
    story: "story",
  };
  return fr[type] ?? type;
}

/** Detects video either from the stored media_type or the URL extension. */
export function isVideo(post: Pick<Post, "media_type" | "media_url">): boolean {
  if (post.media_type === "video") return true;
  return /\.(mp4|webm|mov|m4v|ogg)(\?|$)/i.test(post.media_url ?? "");
}

/**
 * Renders a post's primary media as <video> or <img> depending on its type.
 * Use everywhere a post thumbnail/preview is shown so videos never render
 * inside a broken <img>.
 */
export function Media({
  post,
  className,
  muted = true,
  controls = false,
  autoPlay = false,
  loop = false,
}: {
  post: Pick<Post, "media_type" | "media_url">;
  className?: string;
  muted?: boolean;
  controls?: boolean;
  autoPlay?: boolean;
  loop?: boolean;
}) {
  const L = useL();
  if (!post.media_url) {
    return (
      <div
        className={`grid place-items-center bg-foreground/5 text-[10px] text-foreground/30 ${className ?? ""}`}
      >
        {L("empty", "vide")}
      </div>
    );
  }
  return isVideo(post) ? (
    <video
      src={post.media_url}
      className={className}
      muted={muted}
      controls={controls}
      autoPlay={autoPlay}
      loop={loop}
      playsInline
      preload="metadata"
    />
  ) : (
    <img src={post.media_url} className={className} alt="" />
  );
}
