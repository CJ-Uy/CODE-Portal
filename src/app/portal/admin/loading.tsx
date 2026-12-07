import { RouteFallback } from "@/components/portal/route-fallback";
import { AdminOverviewLoading, AdminPageLoading } from "./admin-skeletons";

export default function AdminLoading() {
	return <RouteFallback path="/portal/admin" match={<AdminOverviewLoading />} other={<AdminPageLoading />} />;
}
