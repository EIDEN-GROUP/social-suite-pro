import { createFileRoute, Outlet } from "@tanstack/react-router";
import { AppShell } from "@/components/admin/AppShell";

// Layout route for everything under /admin. It MUST render <Outlet /> so that
// child routes (the companies list at /admin and the detail at
// /admin/companies/$slug) have somewhere to display. The Twino studio shell
// (sidebar, bottom bar) wraps every admin screen.
export const Route = createFileRoute("/_authenticated/admin")({
  component: () => (
    <AppShell>
      <Outlet />
    </AppShell>
  ),
});
