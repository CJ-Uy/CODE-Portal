import Form from "next/form";
import Link from "next/link";
import { Check, Search } from "lucide-react";
import { notFound } from "next/navigation";
import { z } from "zod";
import { Button } from "@/components/codeponents/button";
import { Card, CardContent } from "@/components/codeponents/card";
import { Input } from "@/components/codeponents/input";
import { Select } from "@/components/codeponents/select";
import { Field, FieldLabel } from "@/components/codeponents/field";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/codeponents/table";
import { getRepositories } from "@/db";
import { getDb } from "@/db/client";
import { createAttendanceReports } from "@/db/repositories/attendance-reports";
import type { EventFeedbackRow } from "@/db/types";
import { archiveHref, archiveRows, archiveTypes, feedbackCells } from "@/lib/feedback/archive-view";
import { requireActor } from "@/server/auth/actor";
import { can } from "@/server/auth/permissions";
import { isFeatureEnabled } from "@/server/features";
import { loadRetentionPickers } from "../retention/data";
import { firstParams, formatDate, sectionTitle, TermSelector, type SearchParams } from "../shared";

export const dynamic = "force-dynamic";

const querySchema = z.object({
	termId: z.string().max(60).optional(),
	q: z.string().trim().max(100).optional(),
	type: z.string().max(40).optional(),
});

export default async function EventsAdminPage({ searchParams }: { searchParams: Promise<SearchParams> }) {
	const actor = await requireActor();
	if (!can(actor, "retention:record")) notFound();
	const params = querySchema.parse(firstParams(await searchParams));
	const pickers = await loadRetentionPickers(actor);
	const now = new Date();
	const selectedTerm =
		pickers.terms.find((term) => term.id === params.termId) ??
		pickers.terms.find((term) => term.startsAt <= now && term.endsAt >= now) ??
		pickers.terms[0];
	const rows = selectedTerm ? await createAttendanceReports(getDb()).termEventSummaries(actor, selectedTerm.id) : [];
	const filtered = archiveRows(rows, { q: params.q, type: params.type });
	const types = archiveTypes(rows, params.type);
	// Feedback is a planner's view: it needs the surveys surface on and the same permission as the survey admin pages.
	const showFeedback = isFeatureEnabled("surveys") && can(actor, "survey:configure");
	// A failed read degrades to dashes rather than taking the whole archive down.
	const feedback = showFeedback
		? await (await getRepositories()).surveyResults
				.feedbackForEvents(actor, filtered.map((row) => row.eventId))
				.catch(() => new Map<string, EventFeedbackRow>())
		: new Map<string, EventFeedbackRow>();
	const lines = filtered.map((row) => ({ row, cells: feedbackCells(feedback.get(row.eventId)) }));

	return (
		<div className="grid gap-5">
			<header className="border-b border-border pb-5">
				<h1 className="font-serif text-code-page font-normal leading-tight tracking-normal text-code-ink">Events</h1>
				<p className="mt-1 max-w-2xl text-sm leading-6 text-muted-foreground sm:text-base">How each event turned out.</p>
			</header>

			<div className="flex flex-wrap items-end gap-3">
				{selectedTerm ? <TermSelector terms={pickers.terms} selectedTermId={selectedTerm.id} hidden={{ q: params.q, type: params.type }} /> : null}
				<Form action="" className="flex flex-wrap items-end gap-2">
					<input type="hidden" name="termId" value={selectedTerm?.id ?? ""} />
					<Field className="min-w-56 gap-1">
						<FieldLabel htmlFor="event-search">Search</FieldLabel>
						<Input id="event-search" name="q" defaultValue={params.q ?? ""} />
					</Field>
					{types.length > 0 ? (
						<Field className="min-w-40 gap-1">
							<FieldLabel htmlFor="event-type">Type</FieldLabel>
							<Select id="event-type" name="type" defaultValue={params.type ?? ""} className="capitalize">
								<option value="">All types</option>
								{types.map((type) => (
									<option key={type} value={type}>
										{type}
									</option>
								))}
							</Select>
						</Field>
					) : null}
					<Button type="submit" variant="secondary">
						<Search className="size-4" />
						Find
					</Button>
					{params.q || params.type ? <Button asChild variant="ghost"><Link href={archiveHref({ termId: selectedTerm?.id })}>Clear</Link></Button> : null}
				</Form>
			</div>

			<section className="grid min-w-0 gap-3">
					{sectionTitle("Events")}
					<p className="text-sm text-muted-foreground sm:hidden">
						Swipe the table to see attendance{showFeedback ? ", points and feedback" : " and points"}.
					</p>
				<Card className="min-w-0">
				<CardContent className="p-0">
					<Table aria-label="Events and attendance" className={`text-left ${showFeedback ? "min-w-[1080px]" : "min-w-[760px]"}`}>
						<TableHeader>
							<TableRow>
								<TableHead>Event</TableHead>
								<TableHead>Date</TableHead>
								<TableHead>Type</TableHead>
								<TableHead>Status</TableHead>
								<TableHead className="text-right">Attended</TableHead>
								<TableHead className="text-right">Late</TableHead>
								<TableHead className="text-right">Absent</TableHead>
								<TableHead className="text-right">Points issued</TableHead>
									{showFeedback ? (
										<>
										<TableHead className="text-right">Top-2 overall</TableHead>
										<TableHead className="text-right">Responses</TableHead>
										<TableHead className="text-right">Response rate</TableHead>
										<TableHead className="text-center">Debrief</TableHead>
										</>
									) : null}
							</TableRow>
						</TableHeader>
						<TableBody>
								{filtered.length === 0 ? (
								<TableRow>
									<TableCell className="text-muted-foreground" colSpan={showFeedback ? 12 : 8}>No events match. Clear the search or type to see all events.</TableCell>
								</TableRow>
								) : (
									lines.map(({ row, cells }) => (
									<TableRow key={row.eventId}>
										<TableCell className="min-w-0 font-medium">
												<Link href={`/portal/admin/data/events/${row.eventId}`} className="text-primary underline-offset-4 hover:underline [overflow-wrap:anywhere]">
													{row.title}
												</Link>
										</TableCell>
										<TableCell className="tabular-nums text-muted-foreground">{formatDate(row.startsAt)}</TableCell>
										<TableCell className="capitalize">{row.type}</TableCell>
										<TableCell className="capitalize">{row.status}</TableCell>
										<TableCell className="text-right tabular-nums">{row.attendedCount}</TableCell>
										<TableCell className="text-right tabular-nums">{row.lateCount}</TableCell>
										<TableCell className="text-right tabular-nums">{row.absentCount}</TableCell>
										<TableCell className="text-right tabular-nums">{row.pointsIssued}</TableCell>
											{showFeedback ? (
												<>
											<TableCell className="text-right tabular-nums">{cells.topTwo}</TableCell>
											<TableCell className="text-right tabular-nums">{cells.responses}</TableCell>
											<TableCell className="text-right tabular-nums">{cells.rate}</TableCell>
											<TableCell className="text-center">
														{cells.debrief ? (
															<>
																<Check className="mx-auto size-4 text-primary" aria-hidden />
																<span className="sr-only">Debrief written</span>
															</>
														) : (
															"—"
														)}
											</TableCell>
												</>
											) : null}
									</TableRow>
									))
								)}
						</TableBody>
					</Table>
					</CardContent>
				</Card>
			</section>
		</div>
	);
}
