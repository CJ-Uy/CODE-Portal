import { RouteFallback } from "@/components/portal/route-fallback";
import { AdminDataLoading, AdminPageLoading } from "../admin-skeletons";

export default function AdminDataLoadingFallback() {
	return <RouteFallback path="/portal/admin/data" match={<AdminDataLoading />} other={<AdminPageLoading />} />;
}
