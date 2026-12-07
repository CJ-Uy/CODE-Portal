import { RouteFallback } from "@/components/portal/route-fallback";
import { LoadingScreen, PageLoading, Skeleton } from "@/components/ui/skeleton";

/** Mirrors the guides index with its search form, audience tabs, and guide rows. */
function GuidesIndexLoading() {
	return (
		<LoadingScreen label="Loading guides" className="gap-8">
			<div className="grid min-w-0 gap-5 rounded-lg border border-border bg-card p-5 sm:p-7">
				<div className="flex min-w-0 items-start gap-4">
					<Skeleton className="size-12 shrink-0 rounded-lg" />
					<div className="grid min-w-0 gap-2">
						<Skeleton className="h-9 w-64 max-w-full" />
						<Skeleton className="h-4 w-80 max-w-full bg-muted/70" />
					</div>
				</div>
				<Skeleton className="h-11 w-full rounded-md" />
			</div>
			<div className="flex gap-4 border-b border-border/70">
				<Skeleton className="h-10 w-12" />
				<Skeleton className="h-10 w-20 bg-muted/70" />
				<Skeleton className="h-10 w-24 bg-muted/70" />
			</div>
			<div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
				{Array.from({ length: 6 }, (_, index) => (
					<div key={index} className="grid min-h-52 content-start gap-4 rounded-lg border border-border bg-card p-5">
						<Skeleton className="size-10 rounded-lg" />
						<Skeleton className="h-5 w-3/4 max-w-full" />
						<Skeleton className="h-4 w-full bg-muted/70" />
					</div>
				))}
			</div>
		</LoadingScreen>
	);
}

/** The index's shape on the index, and a plain fallback for one guide. */
export default function GuidesLoading() {
	return <RouteFallback path="/portal/guides" match={<GuidesIndexLoading />} other={<PageLoading />} />;
}
