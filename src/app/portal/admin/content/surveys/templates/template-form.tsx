"use client";

import Link from "next/link";
import { unstable_rethrow } from "next/navigation";
import { useState, useTransition, type FormEvent } from "react";
import { Save } from "lucide-react";
import { QuestionEditor } from "@/components/feedback/question-editor";
import { Button } from "@/components/codeponents/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/codeponents/card";
import { Field, FieldLabel } from "@/components/codeponents/field";
import { Input } from "@/components/codeponents/input";
import { Textarea } from "@/components/codeponents/textarea";
import type { SurveyQuestionInput } from "@/db/types";
import { saveTemplateAction } from "../actions";

export type TemplateFormValues = { id: string | null; name: string; description: string; questions: SurveyQuestionInput[] };

export function TemplateForm({ template }: { template: TemplateFormValues }) {
	const [error, setError] = useState<string | null>(null);
	const [pending, startTransition] = useTransition();

	// Submitted by hand rather than as a form action: React resets a form once its action settles, which
	// would wipe the admin's edits on a validation error. Success redirects, so only failures come back.
	function onSubmit(event: FormEvent<HTMLFormElement>) {
		event.preventDefault();
		const data = new FormData(event.currentTarget);
		setError(null);
		startTransition(async () => {
			try {
				const result = await saveTemplateAction(data);
				if (result) setError(result.error);
			} catch (error) {
				// Rethrows the success redirect; anything else (network, expired session) keeps the edits on screen.
				unstable_rethrow(error);
				setError("Couldn't reach the server. Your changes are still here. Try again.");
			}
		});
	}

	return (
		<form onSubmit={onSubmit} className="grid min-w-0 gap-6">
			{template.id ? <input type="hidden" name="id" value={template.id} /> : null}
			<Card aria-label="Template details" className="gap-0">
				<CardHeader><CardTitle>Template details</CardTitle></CardHeader>
				<CardContent className="grid min-w-0 gap-4">
					<Field><FieldLabel htmlFor="template-name">Name</FieldLabel><Input id="template-name" name="name" defaultValue={template.name} maxLength={120} required /></Field>
					<Field><FieldLabel htmlFor="template-description">Description (optional)</FieldLabel><Textarea id="template-description" name="description" defaultValue={template.description} maxLength={300} rows={2} className="min-h-0" /></Field>
				</CardContent>
			</Card>

			<section aria-labelledby="template-questions" className="grid min-w-0 gap-3">
				<h2 id="template-questions" className="font-heading font-normal text-code-group leading-7 tracking-normal text-code-ink">
					Questions
				</h2>
				<QuestionEditor name="questions" initial={template.questions} />
			</section>

			{error ? (
				<p role="alert" className="min-w-0 text-sm text-destructive">
					{error}
				</p>
			) : null}
			<div className="flex flex-wrap items-center gap-3">
				<Button type="submit" disabled={pending}>
					<Save />
					{pending ? "Saving..." : "Save template"}
				</Button>
				<Button asChild variant="ghost">
					<Link href="/portal/admin/content/surveys/templates">Cancel</Link>
				</Button>
			</div>
		</form>
	);
}
