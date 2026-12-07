import Link from "next/link";
import { and, asc, eq, gte, isNull, lt, lte, sql } from "drizzle-orm";
import { Award, CalendarDays, Clock3, Download, ScanLine, Settings2 } from "lucide-react";
import { notFound } from "next/navigation";
import { z } from "zod";
import { Button } from "@/components/codeponents/button";
import { Item, ItemActions, ItemContent, ItemDescription, ItemTitle } from "@/components/codeponents/item";
import { MetricCard } from "@/components/codeponents/metric-card";
import { EmptyState, EmptyStateDescription, EmptyStateIcon, EmptyStateTitle } from "@/components/codeponents/empty-state";
import { PageHeader } from "@/components/portal/page-header";
import type { DrizzleD1Database } from "drizzle-orm/d1";
import { getDb } from "@/db/client";
import * as schema from "@/db/schema";
import { crsEvents, eventPointAwards, surveys } from "@/db/schema";
import { createAttendanceReports } from "@/db/repositories/attendance-reports";
import { loadProgress } from "@/db/repositories/retention";
import { requireActor } from "@/server/auth/actor";
import { can } from "@/server/auth/permissions";
import { ManualRecordSheet } from "./manual-record-sheet";
import { loadRetentionPickers } from "./retention/data";
import { firstParams, formatDateTime, sectionTitle, TermSelector, type SearchParams } from "./shared";

export const dynamic = "force-dynamic";

const querySchema = z.object({ termId: z.string().max(60).optional() });

export default async function DataGroupPage({
	searchParams,
}: {
	searchParams: Promise<SearchParams>;
}) {
	const actor = await requireActor();
	if (!can(actor, "retention:record")) notFound();
	const params = querySchema.parse(firstParams(await searchParams));
	const pickers = await loadRetentionPickers(actor);
	const now = new Date();
	const selectedTerm =
		pickers.terms.find((term) => term.id === params.termId) ??
		pickers.terms.find((term) => term.startsAt <= now && term.endsAt >= now) ??
		pickers.terms[0];
	const db = getDb() as unknown as DrizzleD1Database<typeof schema>;
	const reports = createAttendanceReports(db);
	const [summaries, scanRows, memberRows, awardRows, unsentForms] = selectedTerm
		? await Promise.all([
				reports.termEventSummaries(actor, selectedTerm.id),
				reports.scanLog(actor, selectedTerm.id, { limit: 5 }),
				reports.termMemberSummaries(actor, selectedTerm.id, { limit: 200 }),
				db
					.select({ eventId: eventPointAwards.eventId })
					.from(eventPointAwards)
					.innerJoin(crsEvents, eq(crsEvents.id, eventPointAwards.eventId))
					.where(and(gte(crsEvents.startsAt, selectedTerm.startsAt), lte(crsEvents.startsAt, selectedTerm.endsAt), isNull(crsEvents.deletedAt)))
					.groupBy(eventPointAwards.eventId),
				// A draft never sent leaves every attendee at 75% of the event's points.
				db
					.select({ surveyId: surveys.id, title: crsEvents.title, startsAt: crsEvents.startsAt })
					.from(surveys)
					.innerJoin(crsEvents, eq(crsEvents.id, surveys.eventId))
					.where(
						and(
							eq(surveys.status, "draft"),
							isNull(crsEvents.deletedAt),
							gte(crsEvents.startsAt, selectedTerm.startsAt),
							lte(crsEvents.startsAt, selectedTerm.endsAt),
							lt(sql`coalesce(${crsEvents.endsAt}, ${crsEvents.startsAt})`, now.getTime()),
						),
					)
					.orderBy(asc(crsEvents.startsAt))
					.limit(5),
			])
		: [[], [], [], [], []];
	const awardEventIds = new Set(awardRows.map((row) => row.eventId));
	const endedNoAttendance = summaries
		.filter((event) => event.status === "approved" && (event.endsAt ?? event.startsAt) < now && event.attendedCount === 0)
		.slice(0, 5);
	const awardsNoScans = summaries.filter((event) => awardEventIds.has(event.eventId) && event.attendedCount === 0).slice(0, 5);
	const progress = selectedTerm ? await loadProgress(db, memberRows.map((member) => member.memberId), selectedTerm.id, now) : new Map();
	const missedRequirement = memberRows
		.map((member) => ({ ...member, missed: progress.get(member.memberId)?.missed ?? 0 }))
		.filter((member) => member.missed > 0)
		.sort((a, b) => b.missed - a.missed)
		.slice(0, 5);
	const totalAttended = summaries.reduce((sum, event) => sum + event.attendedCount, 0);
	const totalLate = summaries.reduce((sum, event) => sum + event.lateCount, 0);
	const totalPoints = summaries.reduce((sum, event) => sum + event.pointsIssued, 0);

	return (
		<div className="grid min-w-0 gap-7">
			<PageHeader
				title="Events & points"
				description="What needs your attention this term."
				actions={<>
					<Button asChild variant="outline">
						<Link href="/portal/admin/system/point-types">
							<Settings2 className="size-4" />
							Point types
						</Link>
					</Button>
					<Button asChild variant="outline">
						<Link href="/portal/admin/data/exports">
							<Download className="size-4" />
							Export
						</Link>
					</Button>
					<ManualRecordSheet members={pickers.members} terms={pickers.terms} events={pickers.events} pointTypes={pickers.pointTypes} />
				</>}
			/>

			{selectedTerm ? <TermSelector terms={pickers.terms} selectedTermId={selectedTerm.id} /> : null}

			<div className="grid min-w-0 gap-3 sm:grid-cols-2 xl:grid-cols-4">
				<MetricCard label="Events" value={summaries.length} comparison="In this school year" visual={<CalendarDays className="size-6" aria-hidden />} />
				<MetricCard label="Scans" value={totalAttended} comparison="Attended records" visual={<ScanLine className="size-6" aria-hidden />} />
				<MetricCard label="Late arrivals" value={totalLate} comparison="Past the grace window" visual={<Clock3 className="size-6" aria-hidden />} />
				<MetricCard label="Points" value={totalPoints} comparison="Issued from events" visual={<Award className="size-6" aria-hidden />} />
			</div>

			<section className="grid gap-3">
				<div className="flex items-center justify-between gap-3">
					{sectionTitle("Needs attention")}
					<Link href="/portal/admin/data/events" className="text-sm font-medium text-primary underline-offset-4 hover:underline">
						See all
					</Link>
				</div>
				<div className="grid min-w-0 gap-x-5 gap-y-6 sm:grid-cols-2 2xl:grid-cols-4">
					<AttentionList title="Approved ended with no scans" rows={endedNoAttendance.map((event) => ({ href: `/portal/admin/data/events/${event.eventId}`, label: event.title, meta: formatDateTime(event.startsAt) }))} />
					<AttentionList title="Awarded events with no scans" rows={awardsNoScans.map((event) => ({ href: `/portal/admin/data/events/${event.eventId}`, label: event.title, meta: formatDateTime(event.startsAt) }))} />
					<AttentionList title="Missed a retention requirement" rows={missedRequirement.map((member) => ({ href: `/portal/admin/members/${member.memberId}?termId=${selectedTerm?.id ?? ""}`, label: member.memberName ?? member.memberEmail, meta: `${member.missed} missed` }))} />
					<AttentionList title="Feedback form not sent" rows={unsentForms.map((form) => ({ href: `/portal/admin/content/surveys/${form.surveyId}`, label: form.title, meta: `${formatDateTime(form.startsAt)} · attendees still owed 25%` }))} />
				</div>
			</section>

			<section className="grid gap-3">
				{sectionTitle("Recent scans")}
				{scanRows.length === 0 ? (
					<EmptyState className="min-h-36 rounded-xl border border-dashed border-border/70 bg-card px-5 py-6"><EmptyStateIcon><ScanLine /></EmptyStateIcon><EmptyStateTitle>No scans recorded yet</EmptyStateTitle><EmptyStateDescription>Use event check-in to populate this log.</EmptyStateDescription></EmptyState>
				) : (
					<ul className="grid min-w-0 divide-y divide-border/60 overflow-hidden rounded-xl border border-border/60 bg-card">
						{scanRows.map((row) => (
							<li key={row.id}>
								<Item className="rounded-none px-3 py-3 sm:px-4">
									<ItemContent>
										<ItemTitle className="overflow-visible whitespace-normal font-normal [overflow-wrap:anywhere]">{row.memberName ?? row.memberId ?? "Unknown member"}</ItemTitle>
										<ItemDescription className="text-sm [overflow-wrap:anywhere]">
											{row.action === "event:undo_scan" ? "Undo" : "Scan"} for {row.eventTitle} by {row.scannerName ?? row.scannerId ?? "Unknown scanner"}
										</ItemDescription>
									</ItemContent>
									<ItemActions className="self-start pt-1 text-sm text-muted-foreground">{formatDateTime(row.createdAt)}</ItemActions>
								</Item>
							</li>
						))}
					</ul>
				)}
			</section>
		</div>
	);
}

function AttentionList({ title, rows }: { title: string; rows: { href: string; label: string; meta: string }[] }) {
	return (
		<section aria-label={title} className="grid min-w-0 content-start gap-2">
			<h3 className="font-heading font-normal text-code-compact leading-snug tracking-normal text-code-ink">{title}</h3>
			{rows.length === 0 ? (
				<p className="rounded-lg bg-secondary/35 px-3 py-3 text-sm text-muted-foreground">Nothing needs action here.</p>
			) : (
				<ul className="grid min-w-0 divide-y divide-border/60 overflow-hidden rounded-xl border border-border/60 bg-card">
					{rows.map((row) => (
						<li key={row.href}>
							<Item asChild interactive size="sm" className="rounded-none px-3 py-3">
								<Link href={row.href}>
									<ItemContent>
										<ItemTitle className="overflow-visible whitespace-normal font-normal [overflow-wrap:anywhere]">{row.label}</ItemTitle>
										<ItemDescription className="text-sm [overflow-wrap:anywhere]">{row.meta}</ItemDescription>
									</ItemContent>
								</Link>
							</Item>
						</li>
					))}
				</ul>
			)}
		</section>
	);
}





