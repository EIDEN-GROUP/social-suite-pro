import { createFileRoute, redirect } from "@tanstack/react-router";

// The old "Admins" page became the workspace Team page.
export const Route = createFileRoute("/_authenticated/admin/superadmins")({
  beforeLoad: () => {
    throw redirect({ to: "/admin/team" });
  },
});
