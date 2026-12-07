import { RouteFallback } from "@/components/portal/route-fallback";
import { LoadingScreen, PageHeaderSkeleton, PageLoading, Skeleton } from "@/components/ui/skeleton";

/** Mirrors the library home with its search, filters, and short shelves. */
function LibraryHomeLoading() {
	return (
		<LoadingScreen label="Loading library" className="mx-auto max-w-6xl">
			<div className="flex min-w-0 flex-wrap items-end justify-between gap-3">
				<PageHeaderSkeleton description={false} />
				<div className="flex flex-wrap gap-2">
					<Skeleton className="h-10 w-36 rounded-md" />
					<Skeleton className="h-10 w-24 rounded-md" />
				</div>
			</div>
			<div className="flex min-w-0 gap-2">
				<Skeleton className="h-11 min-w-0 flex-1 rounded-md" />
				<Skeleton className="h-11 w-24 rounded-md" />
			</div>
			<div className="flex min-w-0 flex-wrap gap-3 border-b border-border/70 pb-3">
				{Array.from({ length: 5 }, (_, index) => <Skeleton key={index} className="h-9 w-20" />)}
			</div>
			<div className="grid min-w-0 gap-7">
				{["Recently opened", "Latest"].map((section) => (
					<div key={section} className="grid gap-3">
						<Skeleton className="h-6 w-40" />
						<div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
							{Array.from({ length: 4 }, (_, index) => (
								<div key={index} className="grid min-h-28 content-start gap-2 rounded-lg border border-border bg-card p-4">
									<Skeleton className="h-3 w-20" />
									<Skeleton className="h-4 w-4/5 max-w-full" />
									<Skeleton className="h-3 w-full bg-muted/70" />
								</div>
							))}
						</div>
					</div>
				))}
			</div>
		</LoadingScreen>
	);
}

/** The home shape on the library index, and a plain fallback for deeper pages. */
export default function LibraryLoading() {
	return <RouteFallback path="/portal/library" match={<LibraryHomeLoading />} other={<PageLoading />} />;
}
