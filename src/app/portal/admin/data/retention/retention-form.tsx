"use client";

import { useActionState } from "react";
import { Button } from "@/components/codeponents/button";
import { Field, FieldLabel, FieldLegend, FieldSet } from "@/components/codeponents/field";
import { Input } from "@/components/codeponents/input";
import { Select } from "@/components/codeponents/select";
import { Textarea } from "@/components/codeponents/textarea";
import { recordRetentionAction, type RecordRetentionResult } from "./actions";
import { EventPicker, type EventOption } from "./event-picker";
import { MemberChecklist, type MemberOption } from "./member-checklist";

type Option = { id: string; label: string };
type PointTypeOption = { id: string; key: string; label: string };

export function RetentionForm({
	members,
	termOptions,
	eventOptions,
	pointTypeOptions,
}: {
	members: MemberOption[];
	termOptions: Option[];
	eventOptions: EventOption[];
	pointTypeOptions: PointTypeOption[];
}) {
	const [state, formAction, pending] = useActionState<RecordRetentionResult | null, FormData>(
		recordRetentionAction,
		null,
	);

	return (
		<form action={formAction} className="grid gap-6">
			<FieldSet>
				<FieldLegend>Members</FieldLegend>
				<MemberChecklist members={members} />
			</FieldSet>

			<Field>
				<FieldLabel htmlFor="record-term">School year</FieldLabel>
				<Select id="record-term" name="termId" defaultValue={termOptions[0]?.id ?? ""} required>
					{termOptions.map((term) => (
						<option key={term.id} value={term.id}>
							{term.label}
						</option>
					))}
				</Select>
			</Field>

			<Field>
				<FieldLabel htmlFor="record-point-type">Point type</FieldLabel>
				<Select
					id="record-point-type"
					name="pointTypeId"
					defaultValue={pointTypeOptions[0]?.id ?? ""}
					required
				>
					{pointTypeOptions.map((option) => (
						<option key={option.id} value={option.id}>
							{option.label}
						</option>
					))}
				</Select>
			</Field>

			<FieldSet>
				<FieldLegend>Event (optional)</FieldLegend>
				<EventPicker events={eventOptions} />
			</FieldSet>

			<Field>
				<FieldLabel htmlFor="record-points">Points (optional, may be negative)</FieldLabel>
				<Input id="record-points" name="points" type="number" inputMode="decimal" step="0.01" placeholder="Leave blank for none" />
			</Field>

			<Field>
				<FieldLabel htmlFor="record-reason">Reason</FieldLabel>
				<Textarea id="record-reason" name="reason" required maxLength={500} placeholder="Submitted the required medical waiver" />
			</Field>

			{state && !state.ok ? <p className="text-sm text-destructive">{state.error}</p> : null}
			{state && state.ok ? (
				<p className="text-sm text-emerald-600">Recorded {state.count} retention record(s).</p>
			) : null}

			<div>
				<Button type="submit" disabled={pending}>
					{pending ? "Adding..." : "Add manual record"}
				</Button>
			</div>
		</form>
	);
}
