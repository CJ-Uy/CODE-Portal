"use client";

import { useActionState } from "react";
import { CalendarRange, Plus, Save } from "lucide-react";
import { Badge } from "@/components/codeponents/badge";
import { Button } from "@/components/codeponents/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/codeponents/card";
import { EmptyState, EmptyStateDescription, EmptyStateIcon, EmptyStateTitle } from "@/components/codeponents/empty-state";
import { Field, FieldDescription, FieldLabel } from "@/components/codeponents/field";
import { Input } from "@/components/codeponents/input";
import type { TermAdminRow } from "@/db/repositories/retention";
import { toLocalDate } from "@/lib/date-slots";
import { semesterBoundary } from "@/lib/retention-parts";
import { upsertTermAction } from "./actions";

function TermFields({ row }: { row?: TermAdminRow }) {
	const idPrefix = row?.id ?? "new-school-year";
	return (
		<>
			<Field><FieldLabel htmlFor={`${idPrefix}-name`}>Name</FieldLabel><Input id={`${idPrefix}-name`} name="name" required maxLength={80} defaultValue={row?.name} placeholder="SY 2026-2027" /></Field>
			<div className="grid gap-4 sm:grid-cols-2">
				<Field><FieldLabel htmlFor={`${idPrefix}-starts`}>First day</FieldLabel><Input id={`${idPrefix}-starts`} type="date" name="startsOn" required defaultValue={row && toLocalDate(row.startsAt)} /></Field>
				<Field><FieldLabel htmlFor={`${idPrefix}-ends`}>Last day</FieldLabel><Input id={`${idPrefix}-ends`} type="date" name="endsOn" required defaultValue={row && toLocalDate(row.endsAt)} /><FieldDescription>Inclusive: the year runs to 11:59 PM on this day.</FieldDescription></Field>
			</div>
			<Field className="sm:max-w-[calc(50%-0.5rem)]"><FieldLabel htmlFor={`${idPrefix}-semester-start`}>2nd semester starts</FieldLabel><Input id={`${idPrefix}-semester-start`} type="date" name="secondSemesterStartsOn" required defaultValue={row && toLocalDate(semesterBoundary(row))} /><FieldDescription>Semester parts need a point before this day and another from it on. Intersession counts as 1st semester.</FieldDescription></Field>
		</>
	);
}

function TermForm({ row }: { row?: TermAdminRow }) {
	const [state, formAction, pending] = useActionState(upsertTermAction, null);
	return (
		<form action={formAction} className="grid gap-4">
			<input type="hidden" name="id" value={row?.id ?? ""} />
			<TermFields row={row} />
			{state?.error ? (
				<p role="alert" className="rounded-lg border border-destructive/40 bg-destructive/10 px-3 py-2 text-sm text-destructive">
					{state.error}
				</p>
			) : null}
			<div>
				<Button type="submit" disabled={pending}>
					{row ? <Save /> : <Plus />}
					{row ? "Save changes" : "Add school year"}
				</Button>
			</div>
		</form>
	);
}

export function SchoolYearsManager({ rows }: { rows: TermAdminRow[] }) {
	const hasCurrent = rows.some((row) => row.isCurrent);
	return (
		<div className="grid gap-6">
			{hasCurrent ? null : (
				<p
					role="status"
					className="rounded-lg border border-destructive/40 bg-destructive/10 px-4 py-3 text-sm text-destructive"
				>
					No school year covers today, so check-ins and points cannot be recorded. Add one whose dates include today.
				</p>
			)}

			<Card>
				<CardHeader>
					<CardTitle>School years</CardTitle>
					<CardDescription>
						Attendance and points attach to the school year covering the day they happen. Dates cannot overlap, and
						school years are never deleted here: removing one would erase every scan and point recorded against it.
					</CardDescription>
				</CardHeader>
				<CardContent>
					{rows.length === 0 ? (
						<EmptyState className="min-h-36 rounded-lg border border-dashed"><EmptyStateIcon><CalendarRange /></EmptyStateIcon><EmptyStateTitle>No school years yet</EmptyStateTitle><EmptyStateDescription>Add the first one below.</EmptyStateDescription></EmptyState>
					) : (
						<ul className="divide-y divide-border/60">
							{rows.map((row) => (
								<li key={row.id} className="grid gap-4 py-5 first:pt-0 last:pb-0">
									<div className="flex min-w-0 flex-wrap items-center gap-2">
										<CalendarRange className="size-4 shrink-0 text-muted-foreground" aria-hidden />
										<h3 className="min-w-0 break-all text-lg font-normal tracking-normal">{row.name}</h3>
										{row.isCurrent ? <Badge tone="positive" dot>Current</Badge> : null}
									</div>
									<TermForm row={row} />
								</li>
							))}
						</ul>
					)}
				</CardContent>
			</Card>

			<Card>
				<CardHeader>
					<CardTitle>Add school year</CardTitle>
					<CardDescription>Set the span and when the 2nd semester starts. Retention parts are measured against these dates.</CardDescription>
				</CardHeader>
				<CardContent>
					<TermForm />
				</CardContent>
			</Card>
		</div>
	);
}
