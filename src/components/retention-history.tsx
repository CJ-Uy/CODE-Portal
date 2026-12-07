import Link from "next/link";
import { ArrowRight, Check, ChevronDown } from "lucide-react";
import { Button } from "@/components/codeponents/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/codeponents/card";
import { EmptyState, EmptyStateDescription, EmptyStateIcon, EmptyStateTitle } from "@/components/codeponents/empty-state";
import { Field, FieldLabel } from "@/components/codeponents/field";
import { Item, ItemActions, ItemContent, ItemGroup, ItemTitle } from "@/components/codeponents/item";
import { NativeSelect } from "@/components/codeponents/native-select";
import { RetentionActivity } from "@/components/retention-activity";
import { PendingFeedback, RetentionGrid, RetentionVerdict, type NextEvent } from "@/components/retention-parts";
import type { PointTypeRow } from "@/db/repositories/pointTypes";
import type { MyHistoryRecord, MyHistorySummary, PendingShare, TermOption } from "@/db/repositories/retention";
import { formatPoints } from "@/lib/points";
import { pointTotals, type RetentionProgress } from "@/lib/retention-parts";
import { cn } from "@/lib/utils";

function HowItWorks() {
	return (
		<Card className="min-w-0 border border-code-line/25">
		<details className="group min-w-0">
			<summary className="flex min-h-14 cursor-pointer list-none items-center justify-between gap-3 px-5 py-4 text-sm font-semibold text-code-ink transition-colors hover:bg-code-quiet/30 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-code-ring sm:px-6 [&::-webkit-details-marker]:hidden">
				How retention works
				<ChevronDown className="size-4 shrink-0 text-muted-foreground transition-transform duration-200 group-open:rotate-180 motion-reduce:transition-none" aria-hidden />
			</summary>
			<div className="border-t border-code-line/25 px-5 py-5 sm:px-6 sm:py-6">
				<p className="max-w-prose text-base leading-relaxed">You are retained when <strong className="font-semibold">all 12 boxes are met</strong> by the end of the school year.</p>
				<dl className="mt-6 grid gap-5 md:grid-cols-3 md:gap-6">
					<div className="min-w-0">
						<dt className="font-sans text-lg font-semibold text-code-ink">Across the school year</dt>
						<dd className="mt-2 space-y-2 text-sm leading-relaxed text-code-muted">
							<p>4 parts need 1 point any time in the year. The other 4 need 1 point in each semester.</p>
							<p>A 1st-semester box cannot be filled by a 2nd-semester event.</p>
						</dd>
					</div>
					<div className="min-w-0 border-t border-code-line/25 pt-5 md:border-l md:border-t-0 md:pl-6 md:pt-0">
						<dt className="font-sans text-lg font-semibold text-code-ink">Check-in and feedback</dt>
						<dd className="mt-2 text-sm leading-relaxed text-code-muted">If an event has a feedback form, check-in gives <strong className="font-semibold text-code-ink">75% of its points</strong> and answering gives the rest.</dd>
					</div>
					<div className="min-w-0 border-t border-code-line/25 pt-5 md:border-l md:border-t-0 md:pl-6 md:pt-0">
						<dt className="font-sans text-lg font-semibold text-code-ink">Extra and other points</dt>
						<dd className="mt-2 space-y-2 text-sm leading-relaxed text-code-muted">
							<p>Points past 1 are extra. They count toward milestones, not retention.</p>
							<p>Other points, like Feedback, are kept but do not count toward retention.</p>
						</dd>
					</div>
				</dl>
			</div>
		</details>
		</Card>
	);
}

function OtherPoints({ types, totals }: { types: PointTypeRow[]; totals: Map<string, number> }) {
	const rows = types.filter((type) => !type.retentionPeriod && totals.has(type.id));
	return (
		<Card className="h-fit min-w-0 border border-code-line/25">
			<CardHeader>
				<CardTitle>Not counted toward retention</CardTitle>
			</CardHeader>
			<CardContent>
				{rows.length === 0 ? (
					<EmptyState className="px-2 py-4">
						<EmptyStateIcon><Check aria-hidden="true" /></EmptyStateIcon>
						<EmptyStateTitle>No other points this school year</EmptyStateTitle>
					</EmptyState>
				) : (
					<ItemGroup className="divide-y divide-code-line/25 gap-0">
						{rows.map((type) => (
							<Item key={type.id} size="sm" className="min-h-14 px-0">
								<ItemContent><ItemTitle className="whitespace-normal">{type.label}</ItemTitle></ItemContent>
								<ItemActions><span className="font-sans text-xl tabular-nums text-code-accent">{formatPoints(totals.get(type.id) ?? 0)}</span><span className="text-xs text-code-muted">pts</span></ItemActions>
							</Item>
						))}
					</ItemGroup>
				)}
			</CardContent>
		</Card>
	);
}

function Milestones({ types, totals }: { types: PointTypeRow[]; totals: Map<string, number> }) {
	const rows = types.filter((type) => (type.milestones?.length ?? 0) > 0);
	if (rows.length === 0) return null;
	return (
		<Card className="h-fit min-w-0 border border-code-line/25">
			<CardHeader>
				<CardTitle>Milestones</CardTitle>
				<CardDescription>Extra points count here too.</CardDescription>
			</CardHeader>
			<CardContent>
				<ul className="grid min-w-0 divide-y divide-code-line/25">
				{rows.map((type) => {
					const milestones = type.milestones ?? [];
					const points = totals.get(type.id) ?? 0;
					const scale = Math.max(1, points, milestones.at(-1)?.points ?? 0);
					const next = milestones.find((milestone) => points < milestone.points);
					return (
						<li key={type.id} className="grid min-w-0 gap-3 px-4 py-3.5">
							<div className="flex min-w-0 flex-wrap items-baseline justify-between gap-x-3">
								<h3 className="min-w-0 text-sm font-semibold text-code-ink [overflow-wrap:anywhere]">{type.label}</h3>
								<p className="text-sm tabular-nums">
									<span className="font-semibold">{formatPoints(points)}</span>
									<span className="text-code-muted"> {points === 1 ? "point" : "points"}, {next ? `${formatPoints(next.points - points)} more to ${next.title}` : "every milestone reached"}</span>
								</p>
							</div>
							<div
								className="relative mx-1.5 h-1.5 rounded-full bg-code-quiet"
								role="meter"
								aria-label={`${type.label} milestones`}
								aria-valuemin={0}
								aria-valuemax={scale}
								aria-valuenow={Math.max(0, Math.min(points, scale))}
								aria-valuetext={`${formatPoints(points)} points${next ? `, next milestone ${next.title} at ${next.points}` : ""}`}
							>
								<div className="h-full rounded-full bg-code-accent" style={{ width: `${(Math.max(0, Math.min(points, scale)) / scale) * 100}%` }} />
								{milestones.map((milestone) => (
									<span
										key={milestone.points}
										className={cn(
											"absolute top-1/2 size-3 -translate-x-1/2 -translate-y-1/2 rounded-full border-2 ring-2 ring-code-surface",
											points >= milestone.points ? "border-code-accent bg-code-accent" : "border-code-line bg-code-surface",
										)}
										style={{ left: `${(milestone.points / scale) * 100}%` }}
										aria-hidden
									/>
								))}
							</div>
							{/* Each milestone's label sits under its own marker, clamped at the edges.
							    ponytail: labels can touch when milestones crowd one end of the rail; wrap to a list if that shows up. */}
							<ol className="relative mx-1.5 -mt-1 h-8 text-xs">
								{milestones.map((milestone) => {
									const left = (milestone.points / scale) * 100;
									const reached = points >= milestone.points;
									return (
										<li
											key={milestone.points}
											className={cn("absolute top-0 flex max-w-[45%] items-start gap-1 leading-tight", reached ? "font-medium text-code-ink" : "text-code-muted")}
											style={{ left: `${left}%`, transform: `translateX(${left > 85 ? "-100%" : left < 15 ? "0" : "-50%"})` }}
											title={milestone.description || undefined}
										>
											{reached ? <Check className="mt-px size-3.5 shrink-0 text-code-positive" aria-label="Reached" /> : null}
											<span className="min-w-0">
												<span className="tabular-nums">{milestone.points}</span> {milestone.title}
											</span>
										</li>
									);
								})}
							</ol>
						</li>
					);
				})}
				</ul>
			</CardContent>
		</Card>
	);
}

export function RetentionHistory({
	summary,
	records,
	pendingShares,
	progress,
	terms,
	selectedTermId,
	pointTypes,
	nextEvents,
}: {
	summary: MyHistorySummary | null;
	records: MyHistoryRecord[];
	pendingShares: PendingShare[];
	progress: RetentionProgress | null;
	terms: TermOption[];
	selectedTermId: string;
	pointTypes: PointTypeRow[];
	nextEvents: Map<string, NextEvent>;
}) {
	const totals = pointTotals(records);
	const ordered = [...pointTypes].sort((a, b) => a.position - b.position || a.label.localeCompare(b.label));
	return (
		<div className="flex min-w-0 flex-col gap-6">
			<div className="grid min-w-0 gap-4 lg:grid-cols-[minmax(0,1fr)_auto] lg:items-start">
				{summary && progress ? (
					<Card className="min-w-0 border border-code-line/25">
						<CardContent className="p-5 sm:p-6">
							<RetentionVerdict progress={progress} termName={summary.termName} />
						</CardContent>
					</Card>
				) : (
					<EmptyState className="rounded-2xl border border-dashed border-code-line/40">
						<EmptyStateTitle>No school year is set up yet</EmptyStateTitle>
						<EmptyStateDescription>Officers add school years in Admin. Check back later.</EmptyStateDescription>
					</EmptyState>
				)}
				{terms.length > 1 ? (
					<form method="get" className="flex min-w-0 flex-wrap items-end gap-2">
						<Field className="min-w-48">
							<FieldLabel htmlFor="retention-term">School year</FieldLabel>
							<NativeSelect id="retention-term" name="termId" defaultValue={selectedTermId} className="w-auto min-w-0 max-w-full">
								{terms.map((term) => (
									<option key={term.id} value={term.id}>
										{term.name}{term.isCurrent ? " (current)" : ""}
									</option>
								))}
							</NativeSelect>
						</Field>
						<Button type="submit" variant="secondary" className="min-h-11">View</Button>
					</form>
				) : null}
			</div>

			<PendingFeedback shares={pendingShares} />

			{progress && progress.required > 0 ? (
				<section aria-labelledby="requirements" className="grid min-w-0 gap-3">
					<Card className="min-w-0 border border-code-line/25">
						<CardHeader>
							<CardTitle id="requirements">Retention requirements</CardTitle>
							<CardDescription>Each box needs 1 point.</CardDescription>
						</CardHeader>
						<CardContent className="grid gap-4">
							{records.length === 0 ? (
								<p className="flex min-w-0 flex-wrap items-center gap-x-3 gap-y-1 rounded-lg border border-dashed border-code-line/45 px-4 py-3 text-sm">
									<span className="text-code-muted">Nothing yet. Check in at an event to fill your first box.</span>
									<Button asChild variant="link" size="sm" className="min-h-11">
										<Link href="/portal/calendar">See events <ArrowRight aria-hidden="true" /></Link>
									</Button>
								</p>
							) : null}
							<RetentionGrid progress={progress} nextEvents={nextEvents} pendingHref={pendingShares.length > 0 ? "#pending-feedback" : undefined} />
						</CardContent>
					</Card>
					<HowItWorks />
				</section>
			) : summary ? (
				<HowItWorks />
			) : null}

			{summary ? (
				<div className="grid min-w-0 gap-6 lg:grid-cols-2">
					<OtherPoints types={ordered} totals={totals} />
					<Milestones types={ordered} totals={totals} />
				</div>
			) : null}

			{summary ? <RetentionActivity records={records} partIds={ordered.filter((type) => type.retentionPeriod).map((type) => type.id)} /> : null}
		</div>
	);
}
