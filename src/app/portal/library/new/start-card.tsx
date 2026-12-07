"use client";

import { useId } from "react";
import { useFormStatus } from "react-dom";
import { Link2, PenLine, Upload } from "lucide-react";
import { Button } from "@/components/codeponents/button";
import { Card } from "@/components/codeponents/card";
import { Field, FieldError, FieldLabel, FieldLegend, FieldSet } from "@/components/codeponents/field";
import { Input } from "@/components/codeponents/input";
import { RadioGroup, RadioGroupItem } from "@/components/codeponents/radio-group";
import { KIND_LABELS, type LibraryFormat, type LibraryKind } from "@/lib/library/taxonomy";
import { createDraftAction } from "../editor-actions";

const COPY = {
	file: { icon: Upload, heading: "Upload a file", blurb: "A PDF or Office file you already have: a module, a template, a book or paper, or a case study." },
	page: { icon: PenLine, heading: "Write a page", blurb: "Write it here, with headings, images and lists: a guide, an article, a framework or a case study." },
	link: { icon: Link2, heading: "Add a link", blurb: "Point to a website, or to a book or paper that only exists online." },
} as const;

function Start() {
	// Disabled while the draft is being made, so a double tap cannot start two.
	const { pending } = useFormStatus();
	return (
		<Button type="submit" disabled={pending}>
			{pending ? "Starting..." : "Start draft"}
		</Button>
	);
}

export function StartCard({ format, kinds, listId, error }: { format: LibraryFormat; kinds: LibraryKind[]; listId: string; error: string | null }) {
	const { icon: Icon, heading, blurb } = COPY[format];
	const choiceId = useId();
	const titleId = useId();
	const errorId = useId();
	return (
		<Card className="min-w-0 border border-border bg-card shadow-none">
		<form action={createDraftAction} className="grid min-w-0 content-start gap-4 p-4 sm:p-5">
			<input type="hidden" name="format" value={format} />
			{listId ? <input type="hidden" name="listId" value={listId} /> : null}
			<div className="grid gap-2">
				<span className="grid size-10 place-items-center rounded-full bg-secondary text-accent">
					<Icon className="size-5" aria-hidden />
				</span>
				<h2 className="font-heading font-normal text-code-group leading-7 tracking-normal text-code-ink">{heading}</h2>
				<p className="text-sm text-muted-foreground">{blurb}</p>
			</div>
			<FieldSet className="gap-2">
				<FieldLegend>What is it?</FieldLegend>
				<RadioGroup name="kind" defaultValue={kinds[0]} required aria-label="What is it?" className="grid gap-2 sm:grid-cols-2">
					{kinds.map((kind) => {
						const id = `${choiceId}-${kind}`;
						return (
							<div key={kind} className="flex min-h-11 min-w-0 items-center gap-2 rounded-md border border-code-line/35 px-3 py-2 has-[[data-state=checked]]:border-code-accent/60 has-[[data-state=checked]]:bg-code-accent/5 has-[:focus-visible]:ring-2 has-[:focus-visible]:ring-code-ring/60">
								<RadioGroupItem id={id} value={kind} />
								<FieldLabel htmlFor={id} className="min-w-0 cursor-pointer text-sm font-normal [overflow-wrap:anywhere]">{KIND_LABELS[kind]}</FieldLabel>
							</div>
						);
					})}
				</RadioGroup>
			</FieldSet>
			<Field className="gap-2">
				<FieldLabel htmlFor={titleId}>Title</FieldLabel>
				{/* The pattern needs a visible character, so a title of spaces is caught here too. */}
				<Input id={titleId} name="title" required maxLength={200} pattern={String.raw`.*\S.*`} title="Enter a title" placeholder="You can change this later" autoComplete="off" aria-invalid={Boolean(error)} aria-describedby={error ? errorId : undefined} />
				{error ? (
					<FieldError id={errorId} role="alert">{error}</FieldError>
				) : null}
			</Field>
			<Start />
		</form>
		</Card>
	);
}
