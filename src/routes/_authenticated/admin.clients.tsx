import { createFileRoute } from "@tanstack/react-router";
import { AdminHome } from "./admin.index";

export const Route = createFileRoute("/_authenticated/admin/clients")({
  component: () => <AdminHome view="clients" />,
});
