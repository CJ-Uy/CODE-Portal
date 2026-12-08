import Link from "next/link";
import { notFound } from "next/navigation";
import { PartyPopper } from "lucide-react";
import { getRepositories } from "@/db";
import { PointsLeaderboard } from "@/components/points-leaderboard";
import { RetentionHistory } from "@/components/retention-history";
import { requireActor } from "@/server/auth/actor";
import { isFeatureEnabled } from "@/server/features";

export const dynamic = "force-dynamic";

export default async function RetentionHistoryPage({
	searchParams,
}: {
	searchParams: Promise<{ termId?: string; view?: string }>;
}) {
	// The portal layout already redirects signed-out visitors to /signin, so this guard is
	// what a signed-in member hits. Kept above the data loading so a disabled surface
	// never touches a repository.
	if (!isFeatureEnabled("retention")) notFound();

	const actor = await requireActor();
	const params = await searchParams;
	const showLeaderboard = isFeatureEnabled("leaderboard");
	// Gated on the resolved view, not just the tab list, so a hand-typed ?view=leaderboard
	// falls back to the history tab instead of rendering a hidden surface.
	const view = showLeaderboard && params.view === "leaderboard" ? "leaderboard" : "history";

	const repositories = await getRepositories();
	const emptyHistory = { summary: null, records: [], pendingShares: [], progress: null };
	const [terms, history, pointTypeLoad, nextEvents] = await Promise.all([
		repositories.retention.listTerms(actor).catch(() => []),
		view === "history"
			? repositories.retention
					.myHistory(actor, { termId: params.termId })
					.catch(() => emptyHistory)
			: Promise.resolve(emptyHistory),
		view === "history"
			? repositories.pointTypes
					.list()
					.then((rows) => ({ ok: true as const, rows }))
					.catch(() => ({ ok: false as const, rows: [] }))
			: Promise.resolve({ ok: true as const, rows: [] }),
		view === "history" ? repositories.retention.nextPartEvents(actor).catch(() => new Map()) : Promise.resolve(new Map()),
	]);
	let selectedTermId = history.summary?.termId ?? params.termId ?? terms.find((term) => term.isCurrent)?.id ?? "";
	if (view === "leaderboard" && !selectedTermId) {
		const fallbackHistory = await repositories.retention
			.myHistory(actor, { termId: params.termId })
			.catch(() => emptyHistory);
		selectedTermId = fallbackHistory.summary?.termId ?? "";
	}

	const leaderboard =
		view === "leaderboard" && selectedTermId
			? await repositories.retention.publicLeaderboard(actor, { termId: selectedTermId, limit: 500 }).catch(() => [])
			: [];

	const tabs = [
		{ id: "history", label: "My retention", href: "/portal/retention" },
		...(showLeaderboard
			? [{ id: "leaderboard", label: "Leaderboard", href: "/portal/retention?view=leaderboard" }]
			: []),
	];

	return (
		<div className="grid min-w-0 grid-cols-1 gap-5">
			<div>
				<h1 className="font-heading text-3xl">Retention</h1>
				<p className="mt-1 max-w-2xl text-sm text-muted-foreground">
					What you still need to stay a member this school year.
				</p>
			</div>

			<div className="flex gap-2 border-b border-border">
				{tabs.map((tab) => (
					<Link
						key={tab.id}
						href={tab.href}
						aria-current={view === tab.id ? "page" : undefined}
						className={
							view === tab.id
								? "-mb-px border-b-2 border-accent px-3 py-2 text-sm font-semibold text-foreground"
								: "-mb-px border-b-2 border-transparent px-3 py-2 text-sm font-medium text-muted-foreground hover:text-foreground"
						}
					>
						{tab.label}
					</Link>
				))}
			</div>

			{view === "history" ? (
				<RetentionHistory
					summary={history.summary}
					records={history.records}
					pendingShares={history.pendingShares}
					progress={history.progress}
					terms={terms}
					selectedTermId={selectedTermId}
					pointTypes={pointTypeLoad.rows}
					nextEvents={nextEvents}
				/>
			) : (
				<>
					<aside className="flex items-start gap-3 rounded-xl border border-accent/25 bg-gradient-to-r from-accent/10 via-accent/5 to-transparent p-4">
						<span className="grid size-9 shrink-0 place-items-center rounded-full bg-accent/15 text-accent" aria-hidden>
							<PartyPopper className="size-4" />
						</span>
						<div className="grid min-w-0 gap-0.5 text-sm">
							<p className="font-semibold">Just for fun</p>
							<p className="text-muted-foreground">
								Everyone&apos;s points this semester, every category added up, including points that don&apos;t count toward retention. It shows
								who&apos;s been the most active, not who&apos;s on track to stay a member.
							</p>
						</div>
					</aside>
					<PointsLeaderboard rows={leaderboard} meId={actor.memberId} />
				</>
			)}
		</div>
	);
}
