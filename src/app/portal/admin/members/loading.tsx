import { RouteFallback } from "@/components/portal/route-fallback";

function LoadingRows({ count = 4 }: { count?: number }) {
	return (
		<div aria-hidden="true" className="divide-y divide-border/60">
			{Array.from({ length: count }, (_, index) => (
				<div key={index} className="flex items-center gap-3 py-3 first:pt-0 last:pb-0">
					<div className="size-9 shrink-0 animate-pulse rounded-md bg-muted/70" />
					<div className="min-w-0 flex-1 space-y-2">
						<div className="h-4 w-40 max-w-full animate-pulse rounded bg-muted/70" />
						<div className="h-3 w-56 max-w-full animate-pulse rounded bg-muted/50" />
					</div>
				</div>
			))}
		</div>
	);
}

function MembersListFallback() {
	return (
		<div role="status" aria-label="Loading member list" className="grid gap-5">
			<div aria-hidden="true" className="grid gap-2 border-b border-border/60 pb-4">
				<div className="h-8 w-48 max-w-full animate-pulse rounded bg-muted/70" />
				<div className="h-4 w-64 max-w-full animate-pulse rounded bg-muted/50" />
			</div>
			<div aria-hidden="true" className="flex flex-wrap items-end gap-3 border-b border-border/60 pb-5">
				<div className="h-10 w-72 max-w-full animate-pulse rounded-md bg-muted/60" />
				<div className="h-10 w-28 animate-pulse rounded-md bg-muted/60" />
			</div>
			<section className="grid gap-3" aria-label="Members">
				<div aria-hidden="true" className="h-7 w-44 animate-pulse rounded bg-muted/60" />
				<LoadingRows count={5} />
			</section>
		</div>
	);
}

function MembersRouteFallback() {
	return (
		<div role="status" aria-label="Loading member tools" className="grid gap-5">
			<div aria-hidden="true" className="grid gap-2 border-b border-border/60 pb-4">
				<div className="h-8 w-48 max-w-full animate-pulse rounded bg-muted/70" />
				<div className="h-4 w-64 max-w-full animate-pulse rounded bg-muted/50" />
			</div>
			<LoadingRows />
		</div>
	);
}

export default function MembersLoading() {
	return (
		<RouteFallback
			path="/portal/admin/members/list"
			match={<MembersListFallback />}
			other={<MembersRouteFallback />}
		/>
	);
}
