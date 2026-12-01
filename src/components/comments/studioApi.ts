import { supabase } from "@/integrations/supabase/client";
import type { CommentsApi, PostComment } from "./Pins";

const missing = (e: { code?: string; message?: string } | null) =>
  !!e && (e.code === "42P01" || e.code === "PGRST205" || /post_comments/.test(e.message ?? ""));

let me: string | null = null;
async function myName() {
  if (me) return me;
  const { data } = await supabase.auth.getUser();
  const m = (data.user?.user_metadata ?? {}) as { full_name?: string };
  me = m.full_name || (data.user?.email ?? "Studio").split("@")[0]!;
  return me;
}

/** Studio side: reads and writes through the admin's own Supabase session (RLS: superadmin). */
export function studioCommentsApi(companyId: string): CommentsApi {
  return {
    me: "studio",
    async list(postId) {
      const { data, error } = await supabase
        .from("post_comments")
        .select("*")
        .eq("post_id", postId)
        .order("created_at", { ascending: true });
      if (error) {
        if (missing(error)) return { comments: [], available: false };
        throw error;
      }
      return { comments: (data ?? []) as PostComment[], available: true };
    },
    async add({ postId, body, x, y, mediaIndex, parentId }) {
      const { error } = await supabase.from("post_comments").insert({
        post_id: postId,
        company_id: companyId,
        parent_id: parentId ?? null,
        author: "studio",
        author_name: await myName(),
        body,
        x: parentId ? null : (x ?? null),
        y: parentId ? null : (y ?? null),
        media_index: mediaIndex ?? 0,
      });
      if (error)
        throw new Error(
          missing(error) ? "Pinned comments are not switched on yet." : error.message,
        );
    },
    async resolve(id, resolved) {
      const { error } = await supabase
        .from("post_comments")
        .update({ resolved, resolved_at: resolved ? new Date().toISOString() : null })
        .eq("id", id);
      if (error) throw new Error(error.message);
    },
    subscribe(postId, onChange) {
      const ch = supabase
        .channel(`post-comments-${postId}-${Math.random().toString(36).slice(2, 8)}`)
        .on(
          "postgres_changes",
          { event: "*", schema: "public", table: "post_comments", filter: `post_id=eq.${postId}` },
          () => onChange(),
        )
        .subscribe();
      return () => {
        void supabase.removeChannel(ch);
      };
    },
  };
}
