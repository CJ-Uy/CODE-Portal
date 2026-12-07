import { LoadingScreen, Skeleton } from "@/components/ui/skeleton";

export default function SurveyDetailLoading() {
	return (
		<LoadingScreen label="Loading form" className="gap-5">
			<div className="grid gap-2 border-b border-border/60 pb-5">
				<Skeleton className="h-9 w-72 max-w-full sm:h-10" />
				<Skeleton className="h-4 w-56 max-w-full bg-muted/70" />
			</div>
			<div className="grid min-w-0 gap-6 xl:grid-cols-[minmax(0,1fr)_18rem] xl:items-start">
				<div className="grid min-w-0 gap-4">
					<div className="flex flex-wrap gap-5 border-b border-border/60 pb-3">
						<Skeleton className="h-6 w-32" />
						<Skeleton className="h-6 w-40" />
					</div>
					<div className="grid gap-3 border-b border-border/60 py-4">
						<Skeleton className="h-6 w-2/3" />
						<Skeleton className="h-4 w-full max-w-xl bg-muted/70" />
						<Skeleton className="h-24 w-full rounded-md" />
					</div>
					<div className="grid gap-3 py-2">
						<Skeleton className="h-5 w-1/2" />
						<Skeleton className="h-4 w-full bg-muted/70" />
						<Skeleton className="h-4 w-5/6 bg-muted/70" />
					</div>
				</div>
				<div className="grid content-start gap-4 border-t border-border/60 pt-5 xl:border-l xl:border-t-0 xl:pl-5 xl:pt-0">
					<Skeleton className="h-6 w-40" />
					<Skeleton className="h-10 w-full rounded-md" />
					<Skeleton className="h-10 w-32 rounded-md" />
				</div>
			</div>
		</LoadingScreen>
	);
}
