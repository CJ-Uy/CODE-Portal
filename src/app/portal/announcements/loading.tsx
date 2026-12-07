import { LoadingScreen, PageHeaderSkeleton, Skeleton } from "@/components/ui/skeleton";

/** Mirrors the announcements feed with a compact header and a few notice rows. */
export default function AnnouncementsLoading() {
	return (
		<LoadingScreen label="Loading announcements" className="gap-5">
			<PageHeaderSkeleton description={false} />
			<div className="grid gap-4">
				{Array.from({ length: 3 }, (_, index) => (
					<div key={index} className="grid gap-3 rounded-lg border border-border bg-card p-5">
						<div className="flex items-center gap-3">
							<Skeleton className="h-4 w-16" />
							<Skeleton className="ml-auto h-3 w-20 bg-muted/70" />
						</div>
						<Skeleton className="h-6 w-2/3 max-w-full" />
						<Skeleton className="h-4 w-full bg-muted/70" />
						<Skeleton className="h-4 w-4/5 bg-muted/70" />
					</div>
				))}
			</div>
		</LoadingScreen>
	);
}
