import { RouteFallback } from "@/components/portal/route-fallback";
import { LoadingScreen, Skeleton } from "@/components/ui/skeleton";

function ContentIndexLoading() {
	return (
		<LoadingScreen label="Loading content tools">
			<div className="grid gap-2 border-b border-border/60 pb-5">
				<Skeleton className="h-9 w-52 max-w-full sm:h-10" />
				<Skeleton className="h-4 w-full max-w-xl bg-muted/70" />
			</div>
			<div className="grid gap-1">
				{Array.from({ length: 4 }, (_, index) => (
					<div key={index} className="flex items-center gap-4 border-b border-border/60 py-4">
						<Skeleton className="size-10 shrink-0 rounded-md" />
						<div className="grid min-w-0 flex-1 gap-2">
							<Skeleton className="h-5 w-40 max-w-full" />
							<Skeleton className="h-4 w-full max-w-lg bg-muted/70" />
						</div>
						<Skeleton className="size-4 shrink-0" />
					</div>
				))}
			</div>
		</LoadingScreen>
	);
}

function ContentRouteLoading() {
	return (
		<LoadingScreen label="Loading content page">
			<div className="grid gap-2 border-b border-border/60 pb-5">
				<Skeleton className="h-9 w-64 max-w-full sm:h-10" />
				<Skeleton className="h-4 w-full max-w-xl bg-muted/70" />
			</div>
			<div className="grid gap-4">
				<Skeleton className="h-40 w-full rounded-lg" />
				<div className="grid gap-3">
					<Skeleton className="h-5 w-36" />
					<Skeleton className="h-20 w-full rounded-lg" />
					<Skeleton className="h-20 w-full rounded-lg" />
				</div>
			</div>
		</LoadingScreen>
	);
}

export default function ContentLoading() {
	return (
		<RouteFallback
			path="/portal/admin/content"
			match={<ContentIndexLoading />}
			other={<ContentRouteLoading />}
		/>
	);
}
