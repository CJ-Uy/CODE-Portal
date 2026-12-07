import Link from "next/link";
import { eq, sql } from "drizzle-orm";
import { CalendarClock } from "lucide-react";
import { notFound } from "next/navigation";
import { z } from "zod";
import { AttendanceStatusCell } from "@/components/portal/attendance-status-cell";
import { Button } from "@/components/codeponents/button";
import { Card, CardContent } from "@/components/codeponents/card";
import { Item, ItemActions, ItemContent, ItemTitle } from "@/components/codeponents/item";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/codeponents/table";
import type { DrizzleD1Database } from "drizzle-orm/d1";
import { getDb } from "@/db/client";
import * as schema from "@/db/schema";
import { getRepositories } from "@/db";
import { createAttendanceReports } from "@/db/repositories/attendance-reports";
import { crsEvents, eventStaff, retentionRecords } from "@/db/schema";
import { requireActor } from "@/server/auth/actor";
import { can } from "@/server/auth/permissions";
import { isFeatureEnabled } from "@/server/features";
import { displayName, formatDateTime, formatTime, sectionTitle } from "../../shared";
import { formatPoints, quantizePoints } from "@/lib/points";
import { EventFeedbackSections, loadEventFeedback } from "./event-feedback-sections";

export const dynamic = "force-dynamic";

const paramsSchema = z.object({ id: z.string().max(60) });

export default async function EventRosterPage({ params }: { params: Promise<{ id: string }> }) {
	const actor = await requireActor();
	if (!can(actor, "retention:record")) notFound();
	const { id } = paramsSchema.parse(await params);
	const db = getDb() as unknown as DrizzleD1Database<typeof schema>;
	// The roster stays on retention:record; the feedback and debrief sections need survey:configure as well.
	const showFeedback = isFeatureEnabled("surveys") && can(actor, "survey:configure");
	// Every read needs only the id, so the event row goes out with them rather than ahead of them.
	const [[event], roster, scannerRows, pointRows, feedbackLoad] = await Promise.all([
		db.select().from(crsEvents).where(eq(crsEvents.id, id)).limit(1),
		createAttendanceReports(db).eventRoster(actor, id),
		db.select({ count: sql<number>`count(*)` }).from(eventStaff).where(eq(eventStaff.eventId, id)),
		db
			.select({ memberId: retentionRecords.memberId, points: sql<number>`coalesce(sum(coalesce(${retentionRecords.points}, 0)), 0)` })
			.from(retentionRecords)
			.where(eq(retentionRecords.eventId, id))
			.groupBy(retentionRecords.memberId),
		showFeedback ? getRepositories().then((repositories) => loadEventFeedback(repositories, actor, id)) : Promise.resolve(null),
	]);
	if (!event) notFound();
	const pointsByMember = new Map(pointRows.map((row) => [row.memberId, quantizePoints(Number(row.points))]));
	const attendees = roster.filter((row) => row.scannedAt);
	const absents = roster.filter((row) => !row.scannedAt);
	const scannerCount = Number(scannerRows[0]?.count ?? 0);
	const checkinOpens = new Date(event.startsAt.getTime() - 30 * 60_000);

	return (
		<div className="grid gap-5">
			<header className="border-b border-border pb-5">
				<h1 className="min-w-0 font-serif text-code-page font-normal leading-tight tracking-normal text-code-ink text-balance [overflow-wrap:anywhere]">{event.title}</h1>
				<p className="mt-1 max-w-2xl text-sm leading-6 text-muted-foreground sm:text-base">Who attended, and who was late.</p>
				<div className="mt-3 flex flex-wrap gap-x-4 gap-y-1 text-sm text-muted-foreground">
					<span className="tabular-nums">{formatDateTime(event.startsAt)}</span>
					<span className="min-w-0 break-all">{event.place}</span>
					<span className="capitalize">{event.type}</span>
					<span className="tabular-nums">Grace {event.graceMinutes ?? 15} min</span>
					<span className="tabular-nums">{attendees.length} attended</span>
					<span className="tabular-nums">{absents.length} absent</span>
				</div>
			</header>

			{feedbackLoad ? <EventFeedbackSections eventId={id} load={feedbackLoad} /> : null}

			{attendees.length === 0 ? (
				<Card>
					<CardContent className="flex flex-wrap items-center justify-between gap-3 p-4 text-sm text-muted-foreground">
						<div className="flex min-w-0 items-center gap-3">
							<CalendarClock className="size-4 shrink-0" />
							<p>
								{scannerCount === 0
									? "No one has checked in, and no scanner is assigned. Assign a scanner from the event staff panel."
									: `No one has checked in. Check-in opens 30 minutes before start, at ${formatTime(checkinOpens)}.`}
							</p>
						</div>
						{scannerCount === 0 ? (
							<Button asChild variant="outline" size="sm">
								<Link href={`/portal/calendar/${id}`}>Open event</Link>
							</Button>
						) : null}
					</CardContent>
				</Card>
			) : null}

			<section className="grid gap-3">
				{sectionTitle("Attendees")}
				<Card>
					<CardContent className="p-0">
						<Table aria-label="Attendees and check-in details" className="min-w-[760px] text-left">
							<TableHeader>
								<TableRow>
									<TableHead>Member</TableHead>
									<TableHead>Scanned at</TableHead>
									<TableHead>Status</TableHead>
									<TableHead>Scanned by</TableHead>
									<TableHead className="text-right">Points</TableHead>
								</TableRow>
							</TableHeader>
							<TableBody>
								{attendees.length === 0 ? (
									<TableRow>
										<TableCell className="text-muted-foreground" colSpan={5}>Scans will appear here when check-in starts.</TableCell>
									</TableRow>
								) : (
									attendees.map((row) => (
										<TableRow key={row.memberId}>
											<TableCell className="min-w-0">
												<Link href={`/portal/admin/members/${row.memberId}`} className="break-all font-medium text-primary underline-offset-4 hover:underline">
													{displayName(row)}
												</Link>
											</TableCell>
											<TableCell className="tabular-nums text-muted-foreground">{row.scannedAt ? formatTime(row.scannedAt) : ""}</TableCell>
											<TableCell><AttendanceStatusCell scannedAt={row.scannedAt} startsAt={row.startsAt} graceMinutes={row.graceMinutes} /></TableCell>
											<TableCell className="min-w-0 break-all">{row.scannedByName ?? row.scannedById ?? "Unknown"}</TableCell>
											<TableCell className="text-right tabular-nums">{formatPoints(pointsByMember.get(row.memberId) ?? 0)}</TableCell>
										</TableRow>
									))
								)}
							</TableBody>
						</Table>
					</CardContent>
				</Card>
			</section>

			{absents.length > 0 ? (
				<details className="rounded-lg border border-border bg-card p-4">
					<summary className="cursor-pointer text-sm font-medium text-foreground">Show {absents.length} absent</summary>
					<ul className="mt-3 grid min-w-0 divide-y divide-border/60 overflow-hidden rounded-lg border border-border/60 bg-card">
						{absents.map((row) => (
							<li key={row.memberId}>
								<Item asChild interactive className="rounded-none px-3 py-2.5">
									<Link href={`/portal/admin/members/${row.memberId}`}>
										<ItemContent><ItemTitle className="text-foreground">{displayName(row)}</ItemTitle></ItemContent>
										<ItemActions className="text-xs text-muted-foreground">Absent</ItemActions>
									</Link>
								</Item>
							</li>
						))}
					</ul>
				</details>
			) : null}
		</div>
	);
}



