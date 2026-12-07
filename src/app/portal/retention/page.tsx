import Link from "next/link";
import { notFound } from "next/navigation";
import { PartyPopper } from "lucide-react";
import { getRepositories } from "@/db";
import { PointsLeaderboard } from "@/components/points-leaderboard";
import { RetentionHistory } from "@/components/retention-history";
import { Button } from "@/components/codeponents/button";
import { Card, CardContent } from "@/components/codeponents/card";
import { PageHeader } from "@/components/portal/page-header";
import { PortalPage } from "@/components/portal/page-layout";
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
	const [terms, history, pointTypeLoad, nextEvents] = await Promise.all([
		repositories.retention.listTerms(actor).catch(() => []),
		repositories.retention
			.myHistory(actor, { termId: params.termId })
			.catch(() => ({ summary: null, records: [], pendingShares: [], progress: null })),
		repositories.pointTypes
			.list()
			.then((rows) => ({ ok: true as const, rows }))
			.catch(() => ({ ok: false as const, rows: [] })),
		view === "history" ? repositories.retention.nextPartEvents(actor).catch(() => new Map()) : Promise.resolve(new Map()),
	]);
	const selectedTermId = history.summary?.termId ?? params.termId ?? terms.find((term) => term.isCurrent)?.id ?? "";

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
		<PortalPage className="gap-5">
			<PageHeader title="Retention" description="What you still need to stay a member this school year." />

			<nav aria-label="Retention views" className="flex flex-wrap gap-2">
				{tabs.map((tab) => (
					<Button key={tab.id} asChild variant={view === tab.id ? "secondary" : "outline"} size="lg" className="min-h-11">
						<Link href={tab.href} aria-current={view === tab.id ? "page" : undefined}>{tab.label}</Link>
					</Button>
				))}
			</nav>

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
					<Card className="min-w-0 border border-code-line/25">
						<CardContent className="flex min-w-0 items-start gap-3 p-4">
							<span className="grid size-9 shrink-0 place-items-center rounded-lg bg-code-accent-soft text-code-accent" aria-hidden="true">
								<PartyPopper className="size-4" />
							</span>
							<div className="grid min-w-0 gap-0.5 text-sm">
								<p className="font-medium text-code-ink">Leaderboard points</p>
								<p className="text-code-muted">
									Everyone&apos;s points this semester, every category added up, including points that don&apos;t count toward retention. It shows
									who&apos;s been the most active, not who&apos;s on track to stay a member.
								</p>
							</div>
					</CardContent>
					</Card>
					<PointsLeaderboard rows={leaderboard} meId={actor.memberId} />
				</>
			)}
		</PortalPage>
	);
}
