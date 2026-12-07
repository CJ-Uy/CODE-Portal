"use client";

import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { Send, X } from "lucide-react";
import { Badge } from "@/components/codeponents/badge";
import { Button } from "@/components/codeponents/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/codeponents/card";
import { Field, FieldGroup, FieldLabel, FieldLegend, FieldSet } from "@/components/codeponents/field";
import { Input } from "@/components/codeponents/input";
import { NativeSelect } from "@/components/codeponents/native-select";
import { RadioGroup, RadioGroupItem } from "@/components/codeponents/radio-group";
import { Textarea } from "@/components/codeponents/textarea";
import type { EventSignupAnswers, EventSignupField } from "@/lib/event-signup-form";
import { rsvpAction } from "./actions";

export function EventSignupPanel({
	eventId,
	form,
	initialState,
	initialAnswers,
}: {
	eventId: string;
	form: EventSignupField[];
	initialState: "going" | "none";
	initialAnswers: EventSignupAnswers;
}) {
	const router = useRouter();
	const [answers, setAnswers] = useState<EventSignupAnswers>(initialAnswers);
	const [state, setState] = useState(initialState);
	const [error, setError] = useState<string | null>(null);
	const [pending, startTransition] = useTransition();
	const going = state === "going";

	function setAnswer(id: string, value: string) {
		setAnswers((current) => ({ ...current, [id]: value }));
	}

	function submit(nextState: "going" | "none") {
		setError(null);
		startTransition(async () => {
			try {
				await rsvpAction(eventId, nextState, nextState === "going" ? answers : {});
				setState(nextState);
				router.refresh();
			} catch (e) {
				setError(e instanceof Error ? e.message : "Could not save signup.");
			}
		});
	}

	return (
		<Card>
			<CardHeader>
				<div className="flex items-center justify-between gap-3">
					<CardTitle>Signup</CardTitle>
					<Badge tone={going ? "positive" : "neutral"} appearance="minimal">{going ? "Going" : "Not going"}</Badge>
				</div>
				<CardDescription>Tell the organizers if you plan to attend.</CardDescription>
			</CardHeader>
			<CardContent className="grid gap-4">
				{form.length > 0 ? (
					<FieldGroup className="gap-4">
						{form.map((field) => {
							const answerId = `event-signup-${field.id}`;
							const label = <>{field.label}{field.required ? <span className="text-code-danger"> *</span> : null}</>;
							if (field.type === "radio") {
								return (
									<FieldSet key={field.id} className="gap-2">
										<FieldLegend>{label}</FieldLegend>
										<RadioGroup
											aria-label={field.label}
											aria-required={field.required || undefined}
											name={field.id}
											value={answers[field.id] ?? ""}
											onValueChange={(value) => setAnswer(field.id, value)}
											className="gap-2"
										>
											{field.options.map((option, index) => {
												const optionId = `${answerId}-${index}`;
												return (
													<Field key={optionId} className="grid-cols-[auto_1fr] items-center gap-2">
														<RadioGroupItem id={optionId} value={option} />
														<FieldLabel htmlFor={optionId}>{option}</FieldLabel>
													</Field>
												);
											})}
										</RadioGroup>
									</FieldSet>
								);
							}

							return (
								<Field key={field.id}>
									<FieldLabel htmlFor={answerId}>{label}</FieldLabel>
									{field.type === "long_text" ? (
										<Textarea id={answerId} value={answers[field.id] ?? ""} rows={3} onChange={(e) => setAnswer(field.id, e.target.value)} />
									) : field.type === "select" ? (
										<NativeSelect id={answerId} value={answers[field.id] ?? ""} onChange={(e) => setAnswer(field.id, e.target.value)}>
											<option value="">Select</option>
											{field.options.map((option) => <option key={option} value={option}>{option}</option>)}
										</NativeSelect>
									) : (
										<Input id={answerId} value={answers[field.id] ?? ""} onChange={(e) => setAnswer(field.id, e.target.value)} />
									)}
								</Field>
							);
						})}
					</FieldGroup>
				) : null}
				{error ? <p role="alert" className="text-sm text-code-danger">{error}</p> : null}
				<div className="flex flex-wrap gap-2">
					<Button type="button" onClick={() => submit("going")} disabled={pending}>
						<Send />
						{going ? "Update signup" : "Sign up"}
					</Button>
					{going ? (
						<Button type="button" variant="outline" onClick={() => submit("none")} disabled={pending}>
							<X />
							Cancel signup
						</Button>
					) : null}
				</div>
			</CardContent>
		</Card>
	);
}
