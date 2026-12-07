import { RouteFallback } from "@/components/portal/route-fallback";

function ActivityRows({ count = 4 }: { count?: number }) {
	return (
		<div aria-hidden="true" className="divide-y divide-border/60">
			{Array.from({ length: count }, (_, index) => (
				<div key={index} className="grid gap-2 py-4 first:pt-0 last:pb-0">
					<div className="h-4 w-72 max-w-full animate-pulse rounded bg-muted/70" />
					<div className="h-3 w-full max-w-xl animate-pulse rounded bg-muted/50" />
				</div>
			))}
		</div>
	);
}

function AuditFallback() {
	return (
		<div role="status" aria-label="Loading activity log" className="grid gap-5">
			<div aria-hidden="true" className="grid gap-2 border-b border-border/60 pb-4">
				<div className="h-8 w-48 animate-pulse rounded bg-muted/70" />
				<div className="h-4 w-64 max-w-full animate-pulse rounded bg-muted/50" />
			</div>
			<div aria-hidden="true" className="flex flex-wrap gap-4 border-b border-border/60 pb-3">
				{Array.from({ length: 6 }, (_, index) => <div key={index} className="h-4 w-16 animate-pulse rounded bg-muted/60" />)}
			</div>
			<ActivityRows count={5} />
		</div>
	);
}

function SystemRouteFallback() {
	return (
		<div role="status" aria-label="Loading system settings" className="grid gap-5">
			<div aria-hidden="true" className="grid gap-2 border-b border-border/60 pb-4">
				<div className="h-8 w-48 animate-pulse rounded bg-muted/70" />
				<div className="h-4 w-64 max-w-full animate-pulse rounded bg-muted/50" />
			</div>
			<ActivityRows count={3} />
		</div>
	);
}

export default function SystemLoading() {
	return (
		<RouteFallback
			path="/portal/admin/system/audit"
			match={<AuditFallback />}
			other={<SystemRouteFallback />}
		/>
	);
}
