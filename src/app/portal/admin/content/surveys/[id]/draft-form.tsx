"use client";

import { unstable_rethrow } from "next/navigation";
import { useRef, useState, useTransition, type FormEvent } from "react";
import { Save } from "lucide-react";
import { QuestionEditor } from "@/components/feedback/question-editor";
import { Button } from "@/components/codeponents/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/codeponents/card";
import { Field, FieldLabel } from "@/components/codeponents/field";
import { Input } from "@/components/codeponents/input";
import type { SurveyQuestionInput } from "@/db/types";
import { saveDraftAction } from "../actions";

export type DraftFormProps = { surveyId: string; title: string; questions: SurveyQuestionInput[] };

/** `onDirtyChange(true)` fires on every edit; `onDirtyChange(false)` only when a save lands with no edit made since it began. */
export function DraftForm({ surveyId, title, questions, onDirtyChange }: DraftFormProps & { onDirtyChange: (dirty: boolean) => void }) {
	const [error, setError] = useState<string | null>(null);
	const [saved, setSaved] = useState(false);
	const [pending, startTransition] = useTransition();
	// Counts edits, so a save that finishes after the admin kept typing does not mark newer text as saved.
	const edits = useRef(0);

	// Submitted by hand rather than as a form action: React resets a form once its action settles, which would
	// wipe the admin's edits on a validation error.
	function onSubmit(event: FormEvent<HTMLFormElement>) {
		event.preventDefault();
		const data = new FormData(event.currentTarget);
		setError(null);
		setSaved(false);
		const editsAtSubmit = edits.current;
		startTransition(async () => {
			try {
				const result = await saveDraftAction(data);
				if ("error" in result) setError(result.error);
				else if (edits.current === editsAtSubmit) {
					setSaved(true);
					onDirtyChange(false);
				}
			} catch (error) {
				// A thrown action (network, expired session) would otherwise reach the error boundary and drop the edits.
				unstable_rethrow(error);
				setError("Couldn't reach the server. Your changes are still here. Try again.");
			}
		});
	}

	// An edit is typing, or any button in the editor (add, remove, reorder, required). It voids "Saved." and tells
	// the send panel there is something the members would not see.
	const markEdited = () => {
		edits.current += 1;
		setSaved(false);
		onDirtyChange(true);
	};

	return (
		<form
			onSubmit={onSubmit}
			onInput={markEdited}
			onClick={(event) => {
				if ((event.target as HTMLElement).closest("button:not([data-view-only])")) markEdited();
			}}
			className="grid min-w-0 gap-6"
		>
			<input type="hidden" name="surveyId" value={surveyId} />
			<Card aria-label="Form details" className="gap-0">
				<CardHeader><CardTitle>Form details</CardTitle></CardHeader>
				<CardContent><Field><FieldLabel htmlFor="survey-title">Title</FieldLabel><Input id="survey-title" name="title" defaultValue={title} maxLength={200} required /></Field></CardContent>
			</Card>

			<section aria-labelledby="draft-questions" className="grid min-w-0 gap-3">
				<div className="grid min-w-0 gap-1">
					<h2 id="draft-questions" className="font-heading font-normal text-code-group leading-7 tracking-normal text-code-ink">
						1. Check the questions
					</h2>
					<p className="min-w-0 text-sm text-muted-foreground">Open a question to edit it. Save before you send.</p>
				</div>
				<QuestionEditor name="questions" initial={questions} />
			</section>

			<div className="grid min-w-0 gap-3">
				{error ? (
					<p role="alert" className="min-w-0 text-sm text-destructive">
						{error}
					</p>
				) : null}
				{saved ? (
					<p role="status" className="min-w-0 text-sm font-medium text-accent">
						Saved.
					</p>
				) : null}
				<div className="flex flex-wrap items-center gap-3">
					<Button type="submit" disabled={pending}>
						<Save />
						{pending ? "Saving..." : "Save draft"}
					</Button>
					<p className="min-w-0 text-sm text-muted-foreground">Preview and sending use the last saved questions.</p>
				</div>
			</div>
		</form>
	);
}
