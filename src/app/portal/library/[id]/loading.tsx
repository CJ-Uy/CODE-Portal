import { LoadingScreen, Skeleton } from "@/components/ui/skeleton";

/** Mirrors a library item with its title, metadata, actions, and reading area. */
export default function LibraryItemLoading() {
	return (
		<LoadingScreen label="Loading library item" className="mx-auto max-w-4xl">
			<Skeleton className="h-4 w-28" />
			<div className="grid gap-3">
				<div className="flex gap-3">
					<Skeleton className="h-4 w-20" />
					<Skeleton className="h-4 w-24 bg-muted/70" />
				</div>
				<Skeleton className="h-9 w-4/5 max-w-full" />
				<Skeleton className="h-5 w-full max-w-2xl bg-muted/70" />
				<Skeleton className="h-4 w-56 max-w-full" />
				<div className="flex flex-wrap gap-2 pt-1">
					{Array.from({ length: 3 }, (_, index) => (
						<Skeleton key={index} className="h-10 w-24 rounded-md" />
					))}
				</div>
			</div>
			<div className="min-h-80 rounded-lg border border-border bg-card sm:min-h-[26rem]" />
		</LoadingScreen>
	);
}
