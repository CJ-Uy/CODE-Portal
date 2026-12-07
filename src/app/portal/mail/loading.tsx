import { RouteFallback } from "@/components/portal/route-fallback";
import { LoadingScreen, PageHeaderSkeleton, PageLoading, RowsSkeleton, Skeleton } from "@/components/ui/skeleton";

/** Mirrors the inbox with a header action and a short divided list. */
function InboxLoading() {
	return (
		<LoadingScreen label="Loading mail" className="gap-5">
			<div className="flex flex-wrap items-end justify-between gap-3">
				<PageHeaderSkeleton description={false} />
				<Skeleton className="h-9 w-32 rounded-md" />
			</div>
			<RowsSkeleton rows={5} className="rounded-lg" />
		</LoadingScreen>
	);
}

/** The inbox shape on the inbox, and a plain page for one message or preferences. */
export default function MailLoading() {
	return <RouteFallback path="/portal/mail" match={<InboxLoading />} other={<PageLoading />} />;
}
