"use client";

import Link from "next/link";
import { unstable_rethrow } from "next/navigation";
import { useState, useTransition, type FormEvent } from "react";
import { FilePlus2 } from "lucide-react";
import { Button } from "@/components/codeponents/button";
import { EmptyState, EmptyStateDescription, EmptyStateIcon, EmptyStateTitle } from "@/components/codeponents/empty-state";
import { Field, FieldLabel } from "@/components/codeponents/field";
import { Select } from "@/components/codeponents/select";
import { createFromTemplateAction } from "./actions";

export type TemplateChoice = { id: string; label: string };
export type EventChoice = { id: string; label: string };

export function NewForm({ templates, events }: { templates: TemplateChoice[]; events: EventChoice[] }) {
	const [error, setError] = useState<string | null>(null);
	const [pending, startTransition] = useTransition();

	// Submitted by hand rather than as a form action, so a failure keeps the admin's choices. Success redirects.
	function onSubmit(event: FormEvent<HTMLFormElement>) {
		event.preventDefault();
		const data = new FormData(event.currentTarget);
		setError(null);
		startTransition(async () => {
			try {
				const result = await createFromTemplateAction(data);
				if (result) setError(result.error);
			} catch (error) {
				// A thrown action (network, expired session) would otherwise reach the error boundary and drop the choices.
				unstable_rethrow(error);
				setError("Couldn't reach the server. Your changes are still here. Try again.");
			}
		});
	}

	if (templates.length === 0) {
		return (
			<EmptyState className="min-h-40 rounded-xl border border-dashed">
				<EmptyStateIcon><FilePlus2 /></EmptyStateIcon>
				<EmptyStateTitle>No templates to start from</EmptyStateTitle>
				<EmptyStateDescription>Create a feedback template before starting a form.</EmptyStateDescription>
				<Link href="/portal/admin/content/surveys/templates/new" className="font-medium text-accent underline-offset-4 hover:underline">Make a template</Link>
			</EmptyState>
		);
	}

	return (
		<form onSubmit={onSubmit} className="grid min-w-0 gap-4">
			<div className="grid min-w-0 gap-4 sm:grid-cols-2">
				<Field>
					<FieldLabel htmlFor="survey-template-id">Template</FieldLabel>
					<Select id="survey-template-id" name="templateId" defaultValue={templates[0]?.id} required>
						{templates.map((template) => (
							<option key={template.id} value={template.id}>
								{template.label}
							</option>
						))}
					</Select>
				</Field>
				<Field>
					<FieldLabel htmlFor="survey-event-id">Event (optional)</FieldLabel>
					<Select id="survey-event-id" name="eventId" defaultValue="">
						<option value="">No event (general form)</option>
						{events.map((event) => (
							<option key={event.id} value={event.id}>
								{event.label}
							</option>
						))}
					</Select>
				</Field>
			</div>
			{error ? (
				<p role="alert" className="min-w-0 text-sm text-destructive">
					{error}
				</p>
			) : null}
			<div>
				<Button type="submit" disabled={pending}>
					<FilePlus2 />
					{pending ? "Creating..." : "Create draft"}
				</Button>
			</div>
		</form>
	);
}
