import { Skeleton } from "@/components/codeponents/skeleton";

export function CalendarRouteFallback() {
	return (
		<div role="status" aria-label="Loading calendar" className="mx-auto grid w-full min-w-0 gap-5">
			<span className="sr-only">Loading calendar</span>
			<div className="flex flex-wrap items-center justify-between gap-4">
				<div className="grid gap-2">
					<Skeleton className="h-7 w-40 rounded-sm" />
					<Skeleton className="h-4 w-56 rounded-sm" />
				</div>
				<Skeleton className="h-9 w-24 rounded-sm" />
			</div>
			<div className="flex flex-wrap items-center justify-between gap-3">
				<Skeleton className="h-9 w-40 rounded-sm" />
				<Skeleton className="h-9 w-52 rounded-sm" />
			</div>
			<div aria-hidden="true" className="grid min-w-0 grid-cols-7 border-t border-code-line/30">
				<div className="col-span-7 grid grid-cols-7 border-b border-code-line/20">
					{Array.from({ length: 7 }, (_, index) => (
						<div key={`weekday-${index}`} className="grid place-items-center border-r border-code-line/20 py-2 last:border-r-0">
							<Skeleton className="h-3 w-6 rounded-sm" />
						</div>
					))}
				</div>
				{Array.from({ length: 5 }, (_, week) => (
					<div key={`week-${week}`} className="col-span-7 grid grid-cols-7 border-b border-code-line/20">
						{Array.from({ length: 7 }, (_, day) => (
							<div key={`day-${week}-${day}`} className="min-h-16 border-r border-code-line/20 p-2 last:border-r-0 sm:min-h-20">
								<Skeleton className="h-3 w-4 rounded-sm" />
							</div>
						))}
					</div>
				))}
			</div>
		</div>
	);
}

export function EventRouteFallback() {
	return (
		<div role="status" aria-label="Loading event" className="grid min-w-0 gap-5">
			<span className="sr-only">Loading event</span>
			<Skeleton className="h-4 w-28 rounded-sm" />
			<header className="grid min-w-0 gap-3 border-b border-code-line/30 pb-5">
				<Skeleton className="h-9 w-full max-w-xl rounded-sm" />
				<Skeleton className="h-4 w-56 rounded-sm" />
				<Skeleton className="h-4 w-full max-w-2xl rounded-sm" />
			</header>
			<div className="grid min-w-0 gap-5 lg:grid-cols-[minmax(0,1fr)_320px]">
				<div className="grid content-start gap-3 border-t border-code-line/25 pt-4">
					<Skeleton className="h-5 w-32 rounded-sm" />
					<Skeleton className="h-10 w-full rounded-sm" />
					<Skeleton className="h-10 w-full rounded-sm" />
				</div>
				<div className="grid content-start gap-3 border-t border-code-line/25 pt-4">
					<Skeleton className="h-5 w-24 rounded-sm" />
					<Skeleton className="h-32 w-full rounded-sm" />
				</div>
			</div>
			<div className="grid gap-3 border-t border-code-line/25 pt-4">
				<Skeleton className="h-5 w-40 rounded-sm" />
				<Skeleton className="h-12 w-full rounded-sm" />
			</div>
		</div>
	);
}
