"use client";

import { Plus, Trash2 } from "lucide-react";
import { Button } from "@/components/codeponents/button";
import { Checkbox } from "@/components/codeponents/checkbox";
import { Field, FieldDescription, FieldGroup, FieldLabel } from "@/components/codeponents/field";
import { Input } from "@/components/codeponents/input";
import { Item } from "@/components/codeponents/item";
import { NativeSelect } from "@/components/codeponents/native-select";
import { Textarea } from "@/components/codeponents/textarea";
import type { EventSignupField, EventSignupFieldType } from "@/lib/event-signup-form";

const FIELD_TYPES: Array<{ value: EventSignupFieldType; label: string }> = [
	// Label only — the stored key stays "radio" so existing rsvp_form_json blobs keep parsing.
	{ value: "radio", label: "Multiple choice" },
	{ value: "select", label: "Select" },
	{ value: "short_text", label: "Short answer" },
	{ value: "long_text", label: "Long answer" },
];

function newField(): EventSignupField {
	const id = typeof crypto !== "undefined" && "randomUUID" in crypto ? crypto.randomUUID() : `field_${Date.now()}`;
	return { id, type: "radio", label: "", required: true, options: ["Participant", "Observer"] };
}

export function EventSignupFormEditor({
	value,
	onChange,
}: {
	value: EventSignupField[];
	onChange: (fields: EventSignupField[]) => void;
}) {
	function update(index: number, patch: Partial<EventSignupField>) {
		onChange(value.map((field, i) => (i === index ? { ...field, ...patch } : field)));
	}

	return (
		<FieldGroup className="gap-3 rounded-xl border border-dashed border-code-line/35 p-3">
			<div className="flex flex-col items-start gap-3 sm:flex-row sm:items-center sm:justify-between">
				<div>
					<p className="text-sm font-medium text-code-ink">Signup form</p>
					<FieldDescription>Optional questions members answer when they say they are going.</FieldDescription>
				</div>
				<Button type="button" variant="outline" size="sm" className="w-full sm:w-auto" onClick={() => onChange([...value, newField()])}>
					<Plus />
					Add field
				</Button>
			</div>

			{value.length === 0 ? (
				<FieldDescription>No signup questions. Members can still mark themselves going.</FieldDescription>
			) : (
				<ol className="grid gap-3" aria-label="Signup questions">
					{value.map((field, index) => {
						const hasOptions = field.type === "radio" || field.type === "select";
						const typeId = `signup-field-type-${field.id}`;
						const questionId = `signup-field-question-${field.id}`;
						const requiredId = `signup-field-required-${field.id}`;
						const optionsId = `signup-field-options-${field.id}`;
						return (
							<li key={field.id}>
								<Item variant="outline" className="grid gap-3 p-3">
									<div className="grid gap-3 sm:grid-cols-[140px_minmax(0,1fr)_auto]">
										<Field>
											<FieldLabel htmlFor={typeId}>Type</FieldLabel>
											<NativeSelect id={typeId} value={field.type} onChange={(e) => update(index, { type: e.target.value as EventSignupFieldType })}>
												{FIELD_TYPES.map((type) => (
													<option key={type.value} value={type.value}>{type.label}</option>
												))}
											</NativeSelect>
										</Field>
										<Field>
											<FieldLabel htmlFor={questionId}>Question</FieldLabel>
											<Input id={questionId} value={field.label} maxLength={160} onChange={(e) => update(index, { label: e.target.value })} />
										</Field>
										<Button
											type="button"
											variant="ghost"
											size="icon"
											className="self-end text-code-muted hover:text-code-danger"
											aria-label="Remove question"
											onClick={() => onChange(value.filter((_, i) => i !== index))}
										>
											<Trash2 />
										</Button>
									</div>
									<Field className="grid-cols-[auto_1fr] items-center gap-2">
										<Checkbox id={requiredId} checked={field.required} onCheckedChange={(checked) => update(index, { required: checked === true })} />
										<FieldLabel htmlFor={requiredId}>Required</FieldLabel>
									</Field>
									{hasOptions ? (
										<Field>
											<FieldLabel htmlFor={optionsId}>Options</FieldLabel>
											<Textarea
												id={optionsId}
												value={field.options.join("\n")}
												rows={3}
												onChange={(e) => update(index, { options: e.target.value.split("\n").map((line) => line.trim()).filter(Boolean) })}
												placeholder="Participant\nObserver\nOther"
											/>
										</Field>
									) : null}
								</Item>
							</li>
						);
					})}
				</ol>
			)}
		</FieldGroup>
	);
}
