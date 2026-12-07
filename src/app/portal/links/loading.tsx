import { RouteFallback } from "@/components/portal/route-fallback";
import { LoadingScreen, PageHeaderSkeleton, PageLoading, Skeleton } from "@/components/ui/skeleton";

/** Mirrors the links list with a header, toolbar, and short rows. */
function LinksListLoading() {
	return (
		<LoadingScreen label="Loading links" className="gap-5">
			<div className="flex flex-wrap items-end justify-between gap-3">
				<PageHeaderSkeleton description={false} />
				<div className="flex gap-2">
					<Skeleton className="h-11 w-24 rounded-md" />
					<Skeleton className="h-11 w-36 rounded-md" />
				</div>
			</div>
			<div className="h-11 rounded-md border border-border bg-card" />
			<div className="grid gap-2">
				{Array.from({ length: 4 }, (_, index) => (
					<div key={index} className="grid gap-2 rounded-lg border border-border bg-card p-4">
						<div className="flex justify-between gap-3">
							<Skeleton className="h-4 w-48 max-w-full" />
							<Skeleton className="h-3 w-14 bg-muted/70" />
						</div>
						<Skeleton className="h-3 w-32" />
						<Skeleton className="h-3 w-3/5 bg-muted/70" />
					</div>
				))}
			</div>
		</LoadingScreen>
	);
}

/** The list shape on the links index, and a plain page for one link's stats. */
export default function LinksLoading() {
	return <RouteFallback path="/portal/links" match={<LinksListLoading />} other={<PageLoading />} />;
}
