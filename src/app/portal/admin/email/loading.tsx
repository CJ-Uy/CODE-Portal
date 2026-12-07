import { Skeleton } from "@/components/codeponents/skeleton";

export default function Loading() {
	return (
		<div className="grid gap-6" role="status" aria-label="Loading email">
			<div className="grid gap-2">
				<Skeleton className="h-9 w-32" />
				<Skeleton className="h-5 w-72 max-w-full" />
			</div>
			<div className="grid gap-6 lg:grid-cols-[minmax(0,1fr)_280px]">
				<div className="grid content-start gap-6">
					{["scheduled", "recent", "drafts"].map((section) => (
						<section key={section} className="grid gap-3" aria-hidden="true">
							<Skeleton className="h-7 w-36" />
							<div className="grid divide-y divide-border">
								{[0, 1].map((row) => (
									<div key={row} className="grid gap-2 py-3">
										<Skeleton className="h-5 w-3/5 max-w-96" />
										<Skeleton className="h-4 w-2/5 max-w-64" />
									</div>
								))}
							</div>
						</section>
					))}
				</div>
				<aside className="grid content-start gap-4">
					<div className="grid gap-3 border-t border-border pt-4" aria-hidden="true">
						<Skeleton className="h-5 w-40" />
						<Skeleton className="h-2 w-full" />
						<Skeleton className="h-4 w-52 max-w-full" />
					</div>
				</aside>
			</div>
		</div>
	);
}
