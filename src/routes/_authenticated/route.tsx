import { createFileRoute, Outlet, redirect } from "@tanstack/react-router";
import { supabase } from "@/integrations/supabase/client";
import { ApprovalWatcher } from "@/components/ApprovalWatcher";
import { loadWorkspace } from "@/lib/workspace";

export const Route = createFileRoute("/_authenticated")({
  ssr: false,
  head: () => ({ meta: [{ name: "robots", content: "noindex, nofollow" }] }),
  beforeLoad: async ({ location }) => {
    // Use getSession() (local + auto-refreshes an expired access token via the
    // refresh token) rather than getUser() (server validation that fails the
    // moment the 1h access token expires, falsely logging the admin out).
    let user = null;
    try {
      const { data } = await supabase.auth.getSession();
      user = data.session?.user ?? null;
    } catch {
      user = null;
    }
    if (!user) {
      if (typeof window !== "undefined")
        sessionStorage.setItem("post_login_redirect", location.href);
      throw redirect({ to: "/auth" });
    }

    // The studio is for members of a workspace. A signed-in user without one
    // (just signed up, or removed from a team) goes to onboarding to create or
    // join one. Data access itself is enforced by RLS and server checks.
    const ws = await loadWorkspace();
    const onOnboarding = location.pathname.startsWith("/onboarding");
    if (!ws && !onOnboarding) throw redirect({ to: "/onboarding" });
    if (ws && onOnboarding) throw redirect({ to: "/admin" });
    if (location.pathname.startsWith("/admin/platform") && !ws?.isPlatformAdmin) {
      throw redirect({ to: "/admin" });
    }

    return { user };
  },
  component: () => (
    <>
      <Outlet />
      <ApprovalWatcher />
    </>
  ),
});
