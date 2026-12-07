import { LoadingScreen, RowsSkeleton, Skeleton } from "@/components/ui/skeleton";

function AdminHeaderSkeleton({ titleWidth = "w-40", actions = 0 }: { titleWidth?: string; actions?: number }) {
	return (
		<div className="flex min-w-0 flex-wrap items-end justify-between gap-x-6 gap-y-4 border-b border-code-line/35 pb-5">
			<div className="grid min-w-0 gap-2">
				<Skeleton className={`h-9 max-w-full sm:h-10 ${titleWidth}`} />
				<Skeleton className="h-4 w-full max-w-xl bg-muted/70" />
			</div>
			{actions ? (
				<div className="flex flex-wrap gap-2">
					{Array.from({ length: actions }, (_, index) => (
						<Skeleton key={index} className="h-10 w-28 rounded-md" />
					))}
				</div>
			) : null}
		</div>
	);
}

/** A compact fallback for admin tools that use a heading followed by a list or form. */
export function AdminPageLoading() {
	return (
		<LoadingScreen label="Loading admin page" className="gap-6">
			<AdminHeaderSkeleton />
			<RowsSkeleton rows={5} className="rounded-xl border-border/60 bg-white" />
		</LoadingScreen>
	);
}

/** Mirrors the admin landing page's search, section filters, and two-column tool directory. */
export function AdminOverviewLoading() {
	return (
		<LoadingScreen label="Loading admin" className="gap-7">
			<AdminHeaderSkeleton titleWidth="w-32" />
			<div className="grid min-w-0 gap-5">
				<div className="grid gap-3 border-b border-border/60 pb-4">
					<div className="flex flex-wrap items-center justify-between gap-3">
						<Skeleton className="h-11 w-full max-w-md rounded-md" />
						<Skeleton className="h-4 w-28 bg-muted/70" />
					</div>
					<div className="flex flex-wrap gap-2">
						{Array.from({ length: 5 }, (_, index) => (
							<Skeleton key={index} className="h-10 w-24 rounded-md" />
						))}
					</div>
				</div>
				<div className="grid min-w-0 items-start gap-x-8 gap-y-7 lg:grid-cols-2">
					{Array.from({ length: 4 }, (_, group) => (
						<div key={group} className="grid min-w-0 gap-3">
							<div className="flex items-start gap-3">
								<Skeleton className="mt-1 size-5 shrink-0" />
								<div className="grid flex-1 gap-1.5">
									<Skeleton className="h-6 w-40 max-w-full" />
									<Skeleton className="h-4 w-3/4 bg-muted/70" />
								</div>
							</div>
							<div className="divide-y divide-border/60 overflow-hidden rounded-xl border border-border/60 bg-white">
								{Array.from({ length: 3 }, (_, row) => (
									<div key={row} className="grid gap-2 px-4 py-4">
										<Skeleton className="h-4 w-2/5" />
										<Skeleton className="h-3 w-3/5 bg-muted/70" />
									</div>
								))}
							</div>
						</div>
					))}
				</div>
			</div>
		</LoadingScreen>
	);
}

/** Mirrors the events and points overview without placing loading blocks on a tinted canvas. */
export function AdminDataLoading() {
	return (
		<LoadingScreen label="Loading events and points" className="gap-7">
			<AdminHeaderSkeleton titleWidth="w-56" actions={3} />
			<div className="flex flex-wrap items-end gap-2">
				<div className="grid gap-1.5">
					<Skeleton className="h-4 w-24 bg-muted/70" />
					<Skeleton className="h-10 w-56 max-w-full rounded-md" />
				</div>
				<Skeleton className="h-10 w-16 rounded-md" />
			</div>
			<div className="grid min-w-0 gap-3 sm:grid-cols-2 xl:grid-cols-4">
				{Array.from({ length: 4 }, (_, index) => (
					<div key={index} className="flex min-w-0 items-start justify-between gap-4 rounded-xl border border-border/60 bg-white px-4 py-4">
						<div className="grid min-w-0 gap-2">
							<Skeleton className="h-4 w-20" />
							<Skeleton className="h-7 w-14" />
							<Skeleton className="h-3 w-32 max-w-full bg-muted/70" />
						</div>
						<Skeleton className="size-10 shrink-0 rounded-lg" />
					</div>
				))}
			</div>
			<section className="grid gap-4">
				<div className="flex items-center justify-between gap-3">
					<Skeleton className="h-7 w-36" />
					<Skeleton className="h-4 w-16 bg-muted/70" />
				</div>
				<div className="grid min-w-0 gap-x-5 gap-y-6 sm:grid-cols-2 2xl:grid-cols-4">
					{Array.from({ length: 4 }, (_, index) => (
						<div key={index} className="grid min-w-0 content-start gap-2">
							<Skeleton className="h-6 w-4/5 max-w-full" />
							<div className="divide-y divide-border/60 overflow-hidden rounded-xl border border-border/60 bg-white">
								{Array.from({ length: 2 }, (_, row) => (
									<div key={row} className="grid gap-2 px-3 py-3">
										<Skeleton className="h-4 w-3/4" />
										<Skeleton className="h-3 w-2/5 bg-muted/70" />
									</div>
								))}
							</div>
						</div>
					))}
				</div>
			</section>
			<section className="grid gap-3">
				<Skeleton className="h-7 w-32" />
				<RowsSkeleton rows={3} className="rounded-xl border-border/60 bg-white" />
			</section>
		</LoadingScreen>
	);
}
