import Form from "next/form";
import Link from "next/link";
import { Filter } from "lucide-react";
import { notFound } from "next/navigation";
import { z } from "zod";
import { AttendanceStatusCell } from "@/components/portal/attendance-status-cell";
import { Button } from "@/components/codeponents/button";
import { Card, CardContent } from "@/components/codeponents/card";
import { Field, FieldLabel } from "@/components/codeponents/field";
import { Input } from "@/components/codeponents/input";
import { Select } from "@/components/codeponents/select";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/codeponents/table";
import { getDb } from "@/db/client";
import { createAttendanceReports } from "@/db/repositories/attendance-reports";
import { requireActor } from "@/server/auth/actor";
import { can } from "@/server/auth/permissions";
import { loadRetentionPickers } from "../retention/data";
import { firstParams, formatDateTime, PAGE_SIZE, Pager, sectionTitle, TermSelector, type SearchParams } from "../shared";

export const dynamic = "force-dynamic";

const optionalDate = z.preprocess((value) => (value === "" ? undefined : value), z.coerce.date().optional()).catch(undefined);
const scansQuerySchema = z
	.object({
		termId: z.string().max(60).optional(),
		page: z.coerce.number().int().min(1).max(10_000).catch(1),
		eventId: z.string().max(60).optional(),
		scannerId: z.string().max(60).optional(),
		memberId: z.string().max(60).optional(),
		from: optionalDate,
		to: optionalDate,
	});

function dateValue(value: Date | undefined) {
	return value ? value.toISOString().slice(0, 10) : undefined;
}

export default async function ScansAdminPage({ searchParams }: { searchParams: Promise<SearchParams> }) {
	const actor = await requireActor();
	if (!can(actor, "retention:record")) notFound();
	const params = scansQuerySchema.parse(firstParams(await searchParams));
	const invalidRange = Boolean(params.from && params.to && params.from > params.to);
	const pickers = await loadRetentionPickers(actor);
	const now = new Date();
	const selectedTerm =
		pickers.terms.find((term) => term.id === params.termId) ??
		pickers.terms.find((term) => term.startsAt <= now && term.endsAt >= now) ??
		pickers.terms[0];
	const toExclusive = params.to ? new Date(params.to.getTime() + 24 * 60 * 60_000) : undefined;
	const rows = selectedTerm && !invalidRange
		? await createAttendanceReports(getDb()).scanLog(actor, selectedTerm.id, {
				limit: PAGE_SIZE,
				offset: (params.page - 1) * PAGE_SIZE,
				eventId: params.eventId,
				scannerId: params.scannerId,
				memberId: params.memberId,
				from: params.from,
				to: toExclusive,
			})
		: [];
	const urlParams = new URLSearchParams();
	for (const [key, value] of Object.entries({
		termId: selectedTerm?.id,
		eventId: params.eventId,
		scannerId: params.scannerId,
		memberId: params.memberId,
		from: dateValue(params.from),
		to: dateValue(params.to),
	})) if (value) urlParams.set(key, value);
	urlParams.set("page", String(params.page));
	const hasFilters = Boolean(params.eventId || params.scannerId || params.memberId || params.from || params.to);

	return (
		<div className="grid gap-5">
			<header className="border-b border-border pb-5">
				<h1 className="font-serif text-code-page font-normal leading-tight tracking-normal text-code-ink">Scan log</h1>
				<p className="mt-1 max-w-2xl text-sm leading-6 text-muted-foreground sm:text-base">What happened at the door, and who did it.</p>
			</header>

			{selectedTerm ? <TermSelector terms={pickers.terms} selectedTermId={selectedTerm.id} hidden={{ eventId: params.eventId, scannerId: params.scannerId, memberId: params.memberId, from: dateValue(params.from), to: dateValue(params.to) }} /> : null}

			<Form action="" className="grid gap-3 rounded-lg border border-border p-3 sm:grid-cols-2 lg:grid-cols-6">
				<input type="hidden" name="termId" value={selectedTerm?.id ?? ""} />
				<Field className="gap-1">
					<FieldLabel htmlFor="scan-event">Event</FieldLabel>
					<Select id="scan-event" name="eventId" defaultValue={params.eventId ?? ""}>
						<option value="">All events</option>
						{pickers.events.map((event) => <option key={event.id} value={event.id}>{event.label}</option>)}
					</Select>
				</Field>
				<Field className="gap-1">
					<FieldLabel htmlFor="scan-scanner">Scanner</FieldLabel>
					<Select id="scan-scanner" name="scannerId" defaultValue={params.scannerId ?? ""}>
						<option value="">All scanners</option>
						{pickers.members.map((member) => <option key={member.id} value={member.id}>{member.label}</option>)}
					</Select>
				</Field>
				<Field className="gap-1">
					<FieldLabel htmlFor="scan-member">Member</FieldLabel>
					<Select id="scan-member" name="memberId" defaultValue={params.memberId ?? ""}>
						<option value="">All members</option>
						{pickers.members.map((member) => <option key={member.id} value={member.id}>{member.label}</option>)}
					</Select>
				</Field>
				<Field className="gap-1">
					<FieldLabel htmlFor="scan-from">From</FieldLabel>
					<Input id="scan-from" type="date" name="from" defaultValue={dateValue(params.from)} />
				</Field>
				<Field className="gap-1">
					<FieldLabel htmlFor="scan-to">To</FieldLabel>
					<Input id="scan-to" type="date" name="to" min={dateValue(params.from)} defaultValue={dateValue(params.to)} />
				</Field>
				<div className="flex items-end gap-2">
					<Button type="submit" variant="secondary"><Filter className="size-4" />Filter</Button>
					{hasFilters ? <Button asChild variant="ghost"><Link href={`/portal/admin/data/scans?termId=${selectedTerm?.id ?? ""}`}>Clear</Link></Button> : null}
				</div>
			</Form>
			{invalidRange ? <p role="alert" className="text-sm text-destructive">End date must be on or after the start date. Change the dates and filter again.</p> : null}

			<section className="grid gap-3">
				{sectionTitle("Door activity")}
				<Card>
					<CardContent className="p-0">
					<Table aria-label="Door activity" className="min-w-[860px] text-left">
						<TableHeader>
							<TableRow>
								<TableHead>Time</TableHead>
								<TableHead>Member</TableHead>
								<TableHead>Event</TableHead>
								<TableHead>Action</TableHead>
								<TableHead>Status</TableHead>
								<TableHead>Actor</TableHead>
							</TableRow>
						</TableHeader>
						<TableBody>
								{rows.length === 0 ? (
								<TableRow><TableCell className="text-muted-foreground" colSpan={6}>{hasFilters ? "No scans match those filters. Clear filters to return to the scan log." : "No door activity yet. Run check-in from an event to populate this log."}</TableCell></TableRow>
								) : rows.map((row) => {
									const undone = row.action === "event:undo_scan";
									return (
									<TableRow key={row.id} className={undone ? "text-muted-foreground line-through decoration-muted-foreground" : undefined}>
										<TableCell className="tabular-nums">{formatDateTime(row.createdAt)}</TableCell>
										<TableCell className="min-w-0 break-all">{row.memberName ?? row.memberId ?? "Unknown member"}</TableCell>
										<TableCell className="min-w-0"><Link href={`/portal/admin/data/events/${row.eventId}`} className="break-all text-primary underline-offset-4 hover:underline">{row.eventTitle}</Link></TableCell>
										<TableCell>{undone ? "Reversed scan" : "Scanned in"}</TableCell>
										<TableCell><AttendanceStatusCell scannedAt={row.createdAt} startsAt={row.eventStartsAt} graceMinutes={row.graceMinutes} /></TableCell>
										<TableCell className="min-w-0 break-all">{undone ? `Reversed by ${row.scannerName ?? row.scannerId ?? "Unknown actor"}` : row.scannerName ?? row.scannerId ?? "Unknown actor"}</TableCell>
									</TableRow>
									);
								})}
						</TableBody>
					</Table>
					</CardContent>
				</Card>
				<Pager basePath="/portal/admin/data/scans" params={urlParams} page={params.page} hasNext={rows.length === PAGE_SIZE} />
			</section>
		</div>
	);
}
