"use client";

import { useState, useTransition } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { CalendarPlus, ChevronRight } from "lucide-react";
import { Button } from "@/components/codeponents/button";
import { Card } from "@/components/codeponents/card";
import { Checkbox } from "@/components/codeponents/checkbox";
import { Collapsible, CollapsibleContent, CollapsibleTrigger } from "@/components/codeponents/collapsible";
import { DatePicker } from "@/components/codeponents/date-picker";
import { Field, FieldError, FieldGroup, FieldLabel } from "@/components/codeponents/field";
import { Input } from "@/components/codeponents/input";
import { NativeSelect } from "@/components/codeponents/native-select";
import {
	Sheet,
	SheetContent,
	SheetDescription,
	SheetFooter,
	SheetHeader,
	SheetTitle,
	SheetTrigger,
} from "@/components/codeponents/sheet";
import { Textarea } from "@/components/codeponents/textarea";
import { deriveEnd, fromLocalInput, toLocalInput } from "@/lib/date-slots";
import { dateFromManilaDayKey, manilaDayKeyFromDate } from "./event-form-date";
import type { EventSignupField } from "@/lib/event-signup-form";
import type { EventTypeRow } from "@/db/repositories/eventTypeRules";
import { colourClasses } from "@/lib/event-type-colours";
import { cn } from "@/lib/utils";
import { EventDateTimePicker } from "./event-date-time-picker";
import { createEventAction } from "./actions";
import { EventSignupFormEditor } from "./event-signup-form-editor";
import { PlanningLink } from "./planning-link";

// datetime-local yields "YYYY-MM-DDTHH:mm" in local time; z.coerce.date() parses it.
function defaultStart(selectedDay?: string): string {
	const d = new Date(Date.now() + 60 * 60_000);
	d.setUTCMinutes(0, 0, 0);
	const currentDefault = toLocalInput(d);
	if (!selectedDay || !/^\d{4}-\d{2}-\d{2}$/.test(selectedDay)) return currentDefault;
	if (selectedDay === currentDefault.slice(0, 10)) return currentDefault;
	return `${selectedDay}T10:00`;
}

type CreateEventSheetProps = {
	allowedTypes: EventTypeRow[];
	typesUnavailable: boolean;
	canSetReadOnly?: boolean;
	canViewArchive?: boolean;
	hideTrigger?: boolean;
	feedbackTemplates?: Array<{ id: string; label: string }>;
};

export function CreateEventSheet(props: CreateEventSheetProps) {
	const searchParams = useSearchParams();
	const openFromUrl = searchParams.get("create") === "1";
	const selectedDay = searchParams.get("date") ?? undefined;
	return (
		<CreateEventSheetContent
			key={openFromUrl ? `create:${selectedDay ?? ""}` : "closed"}
			{...props}
			openFromUrl={openFromUrl}
			selectedDay={selectedDay}
		/>
	);
}

function CreateEventSheetContent({
	allowedTypes,
	typesUnavailable,
	canSetReadOnly = false,
	canViewArchive = false,
	hideTrigger = false,
	feedbackTemplates = [],
	openFromUrl,
	selectedDay,
}: CreateEventSheetProps & {
	openFromUrl: boolean;
	selectedDay?: string;
}) {
	const router = useRouter();
	// The mobile "+" quick action links to /portal/calendar?create=1 to open this directly.
	const [open, setOpen] = useState(false);
	const [pending, startTransition] = useTransition();
	const [error, setError] = useState<string | null>(null);

	const [title, setTitle] = useState("");
	const [type, setType] = useState(allowedTypes[0]?.type ?? "");
	const [place, setPlace] = useState("");
	const [description, setDescription] = useState("");
	const [startsAt, setStartsAt] = useState(() => defaultStart(selectedDay));
	const [endsAt, setEndsAt] = useState(() => deriveEnd(defaultStart(selectedDay), 60));
	const [capacity, setCapacity] = useState("");
	const [graceMinutes, setGraceMinutes] = useState("");
	const [rsvpForm, setRsvpForm] = useState<EventSignupField[]>([]);
	const [rsvpResponsesPublic, setRsvpResponsesPublic] = useState(false);
	const [allDay, setAllDay] = useState(false);
	const [moreOptionsOpen, setMoreOptionsOpen] = useState(false);
	const [startDay, setStartDay] = useState(() => defaultStart(selectedDay).slice(0, 10));
	const [endDay, setEndDay] = useState(() => defaultStart(selectedDay).slice(0, 10));
	const [readOnly, setReadOnly] = useState(false);
	const [attachFeedback, setAttachFeedback] = useState(false);
	const [feedbackTemplateId, setFeedbackTemplateId] = useState(feedbackTemplates[0]?.id ?? "");

	function reset() {
		const nextStart = defaultStart(selectedDay);
		setTitle("");
		setType(allowedTypes[0]?.type ?? "");
		setPlace("");
		setDescription("");
		setStartsAt(nextStart);
		setEndsAt(deriveEnd(nextStart, 60));
		setCapacity("");
		setGraceMinutes("");
		setRsvpForm([]);
		setRsvpResponsesPublic(false);
		setAllDay(false);
		setMoreOptionsOpen(false);
		setStartDay(nextStart.slice(0, 10));
		setEndDay(nextStart.slice(0, 10));
		setReadOnly(false);
		setAttachFeedback(false);
		setFeedbackTemplateId(feedbackTemplates[0]?.id ?? "");
		setError(null);
	}

	function changeOpen(next: boolean) {
		setOpen(next);
		if (!next) {
			reset();
			if (openFromUrl) {
				const url = new URL(window.location.href);
				url.searchParams.delete("create");
				window.history.replaceState(null, "", `${url.pathname}${url.search}${url.hash}`);
			}
		}
	}

	function submit() {
		setError(null);
		startTransition(async () => {
			try {
				const result = await createEventAction({
					title,
					type,
					place,
					description,
					// All-day sends bare days; the server snaps them to whole UTC+8 day boundaries
					// rather than trusting whatever time the client happened to attach.
					startsAt: fromLocalInput(allDay ? `${startDay}T00:00` : startsAt).toISOString(),
					endsAt: fromLocalInput(allDay ? `${endDay}T00:00` : endsAt).toISOString(),
					capacity: capacity ? Number(capacity) : null,
					graceMinutes: graceMinutes === "" ? null : Number(graceMinutes),
					rsvpForm,
					rsvpResponsesPublic,
					allDay,
					readOnly,
					feedbackTemplateId: attachFeedback && !readOnly ? feedbackTemplateId : null,
				});
				if (!result.ok) {
					setError(result.error);
					return;
				}
				changeOpen(false);
				router.push(`/portal/calendar/${result.id}`);
			} catch (e) {
				setError(e instanceof Error ? e.message : "Could not create the event.");
			}
		});
	}

	const noAllowedTypes = allowedTypes.length === 0;
	const endBeforeStart = allDay
		? Boolean(startDay && endDay && endDay < startDay)
		: Boolean(startsAt && endsAt && fromLocalInput(endsAt) <= fromLocalInput(startsAt));
	const datesFilled = allDay ? Boolean(startDay && endDay) : Boolean(startsAt && endsAt);
	const selectedType = allowedTypes.find((option) => option.type === type);
	const preview = colourClasses(selectedType?.colour ?? "slate");
	const missing = [
		title.trim() ? null : "a title",
		place.trim() ? null : "a place",
		datesFilled ? null : "a date",
		description.trim() ? null : "a description",
	].filter((part): part is string => part !== null);
	const canSubmit = missing.length === 0 && !endBeforeStart && !noAllowedTypes && !typesUnavailable;

	return (
		<Sheet
			open={open || openFromUrl}
			onOpenChange={changeOpen}
		>
			{hideTrigger ? null : (
				<SheetTrigger asChild>
					<Button size="sm" className="desktop-slide-in-from-right">
						<CalendarPlus className="size-4" />
						Create event
					</Button>
				</SheetTrigger>
			)}
			<SheetContent className="h-[100dvh] w-full max-w-none gap-0 overflow-hidden p-0 sm:h-full sm:max-w-lg">
				<SheetHeader className="z-10 shrink-0 border-b border-code-line/35 bg-code-surface ps-5 pe-[calc(3.75rem+env(safe-area-inset-right))] pt-[calc(1.25rem+env(safe-area-inset-top))] pb-4 sm:ps-6 sm:pb-5">
					<SheetTitle>Create event</SheetTitle>
					<SheetDescription>Anyone can host. Your event goes on the calendar right away.</SheetDescription>
					{error ? <p role="alert" className="text-sm text-destructive">{error}</p> : null}
				</SheetHeader>

				<div className="min-h-0 flex-1 overflow-y-auto overscroll-contain ps-5 pe-[calc(1.25rem+env(safe-area-inset-right))] py-4 sm:ps-6 sm:pe-[calc(1.5rem+env(safe-area-inset-right))]">
				<div className="grid gap-4">
					<Field>
						<FieldLabel htmlFor="create-title">Title</FieldLabel>
						<Input id="create-title" maxLength={160} value={title} onChange={(e) => setTitle(e.target.value)} placeholder="Study jam" />
					</Field>

					<Field>
						<FieldLabel htmlFor="create-type">Type</FieldLabel>
						{typesUnavailable ? (
							<p className="text-sm text-destructive">Event types are unavailable right now. Try again shortly.</p>
						) : noAllowedTypes ? (
							<p className="text-sm text-destructive">
								You do not have permission to create any event type.
							</p>
						) : (
							<NativeSelect id="create-type" value={type} onChange={(e) => setType(e.target.value)}>
								{allowedTypes.map((option) => (
									<option key={option.type} value={option.type}>
										{option.label}
									</option>
								))}
							</NativeSelect>
						)}
					</Field>

					{selectedType ? (
						<div className="grid gap-1.5">
							<span className="text-xs text-muted-foreground">How it will look on the calendar</span>
							<div className={cn("flex items-center gap-1 rounded px-1 py-0.5 text-xs", preview.chip)}>
								<span className={cn("size-1.5 shrink-0 rounded-full", preview.dot)} aria-hidden />
								<span className="min-w-0 truncate">{title.trim() || selectedType.label}</span>
							</div>
						</div>
					) : null}

					{canViewArchive && selectedType ? <PlanningLink type={selectedType.type} label={selectedType.label} /> : null}

					<Field>
						<FieldLabel htmlFor="create-place">Place</FieldLabel>
						<Input
							id="create-place"
							maxLength={160}
							value={place}
							onChange={(e) => setPlace(e.target.value)}
							placeholder="Leong Hall"
						/>
					</Field>

					<Card className="flex items-start gap-3 border border-code-line/35 bg-code-surface p-3 text-sm shadow-none">
						<Checkbox
							id="create-all-day"
							checked={allDay}
							onCheckedChange={(checked) => {
								const next = checked === true;
								setAllDay(next);
								// Carry the chosen day across so toggling does not lose the date.
								if (next) {
									const day = startsAt.slice(0, 10);
									setStartDay(day);
									setEndDay((current) => (current < day ? day : current));
								}
							}}
							className="mt-0.5"
						/>
						<div className="grid gap-1">
							<FieldLabel htmlFor="create-all-day">All day / multi-day</FieldLabel>
							<span className="text-xs text-muted-foreground">
								Runs whole days instead of set times. Pick an end date later than the start for a multi-day event.
							</span>
						</div>
					</Card>

					{allDay ? (
						<FieldGroup className="gap-3 sm:grid-cols-2">
							<Field>
								<FieldLabel htmlFor="create-start-day">Starts</FieldLabel>
								<DatePicker
									id="create-start-day"
									locale="en-PH"
									value={dateFromManilaDayKey(startDay) ?? null}
									onValueChange={(next) => {
										const day = manilaDayKeyFromDate(next);
										setStartDay(day);
										setEndDay((current) => (current < day ? day : current));
									}}
								/>
							</Field>
							<Field>
								<FieldLabel htmlFor="create-end-day">Ends</FieldLabel>
								<DatePicker
									id="create-end-day"
									locale="en-PH"
									minDate={dateFromManilaDayKey(startDay)}
									value={dateFromManilaDayKey(endDay) ?? null}
									onValueChange={(next) => setEndDay(manilaDayKeyFromDate(next))}
								/>
							</Field>
						</FieldGroup>
					) : (
						<EventDateTimePicker
							startsAt={startsAt}
							endsAt={endsAt}
							onChange={(next) => {
								setStartsAt(next.startsAt);
								setEndsAt(next.endsAt);
							}}
						/>
					)}
					<p className="text-xs text-muted-foreground">
						{allDay ? "All-day events cover whole days, Manila time." : "Times are in Manila time."}
					</p>
					{endBeforeStart ? (
						<FieldError>
							{allDay ? "End date cannot be before the start date." : "End must be after the start."}
						</FieldError>
					) : null}

					<Field>
						<FieldLabel htmlFor="create-description">Description</FieldLabel>
						<Textarea
							id="create-description"
							maxLength={4000}
							rows={4}
							value={description}
							onChange={(e) => setDescription(e.target.value)}
							placeholder="What's happening, who it's for."
						/>
					</Field>

					{/* Everything a first-time host can skip lives here, so the form opens short. */}
					<Collapsible open={moreOptionsOpen} onOpenChange={setMoreOptionsOpen} className="overflow-hidden rounded-lg border border-code-line/40">
						<CollapsibleTrigger asChild>
							<Button type="button" variant="ghost" className="group h-auto min-h-14 w-full justify-start gap-2 rounded-none px-3 py-2 text-left hover:bg-code-quiet/30 aria-expanded:bg-code-quiet/30">
								<ChevronRight className="size-4 shrink-0 transition-transform group-data-[state=open]:rotate-90" aria-hidden />
							<span className="grid">
								More options
								<span className="text-xs font-normal text-muted-foreground">
									{readOnly ? "Informational only is on" : "Capacity, late time, signup questions, feedback form"}
								</span>
							</span>
							</Button>
						</CollapsibleTrigger>
						<CollapsibleContent className="border-t border-code-line/35 p-3">
							<div className="grid gap-4">
							{canSetReadOnly ? (
								<Card className="flex items-start gap-3 border border-code-line/35 bg-code-surface p-3 text-sm shadow-none">
									<Checkbox
										id="create-read-only"
										checked={readOnly}
										onCheckedChange={(checked) => setReadOnly(checked === true)}
										className="mt-0.5"
									/>
									<div className="grid gap-1">
										<FieldLabel htmlFor="create-read-only">Informational only (read-only)</FieldLabel>
										<span className="text-xs text-muted-foreground">
											Shows on the calendar with no signup, check-in, attendance or points. For things like &ldquo;Finals week&rdquo;
											or &ldquo;Campus closed&rdquo;.
										</span>
									</div>
								</Card>
							) : null}

							{/* Interaction settings are meaningless on an informational event, and the repository
							    clears them on write regardless — so hide rather than show dead controls. */}
							{readOnly ? null : (
								<>
									<Card className="flex items-start gap-3 border border-code-line/35 bg-code-surface p-3 text-sm shadow-none">
										<Checkbox
											id="create-rsvp-responses-public"
											checked={rsvpResponsesPublic}
											onCheckedChange={(checked) => setRsvpResponsesPublic(checked === true)}
											className="mt-0.5"
										/>
										<div className="grid gap-1">
											<FieldLabel htmlFor="create-rsvp-responses-public">Let members see signup answers</FieldLabel>
											<span className="text-xs text-muted-foreground">
												When off, only organizers can see who is going and how they answered the form.
											</span>
										</div>
									</Card>

									<EventSignupFormEditor value={rsvpForm} onChange={setRsvpForm} />

									{feedbackTemplates.length > 0 ? (
										<Card className="grid gap-3 border border-code-line/35 bg-code-surface p-3 text-sm shadow-none">
											<div className="flex items-start gap-3">
												<Checkbox
													id="create-attach-feedback"
													checked={attachFeedback}
													onCheckedChange={(checked) => setAttachFeedback(checked === true)}
													className="mt-0.5"
												/>
												<div className="grid gap-1">
													<FieldLabel htmlFor="create-attach-feedback">Attach a feedback form</FieldLabel>
													<span className="text-xs text-muted-foreground">
														Makes a draft form for this event from a template. Nothing goes out yet: you check the questions and send it from the
														event&apos;s admin page.
													</span>
												</div>
										</div>
											{attachFeedback ? (
											<Field className="pl-7">
												<FieldLabel htmlFor="create-feedback-template">Template</FieldLabel>
												<NativeSelect id="create-feedback-template" value={feedbackTemplateId} onChange={(e) => setFeedbackTemplateId(e.target.value)}>
													{feedbackTemplates.map((template) => (
														<option key={template.id} value={template.id}>
															{template.label}
														</option>
													))}
												</NativeSelect>
											</Field>
											) : null}
									</Card>
									) : null}
								</>
							)}
							{readOnly ? null : (
								<>
									<Field>
										<FieldLabel htmlFor="create-capacity">Capacity <span className="font-normal text-muted-foreground">· optional</span></FieldLabel>
										<Input
											id="create-capacity"
											type="number"
											min={1}
											max={100000}
											value={capacity}
											onChange={(e) => setCapacity(e.target.value)}
											placeholder="No limit"
										/>
									</Field>

									<Field>
										<FieldLabel htmlFor="create-grace-minutes">Late after (minutes)</FieldLabel>
										<Input
											id="create-grace-minutes"
											type="number"
											min={0}
											max={240}
											value={graceMinutes}
											onChange={(e) => setGraceMinutes(e.target.value)}
											placeholder="15"
										/>
										<p className="text-xs text-muted-foreground">
											Members scanned after this many minutes are marked late. Blank uses 15.
										</p>
									</Field>
								</>
							)}
							</div>
						</CollapsibleContent>
					</Collapsible>
				</div>
				</div>

				<SheetFooter className="z-10 mt-0 shrink-0 flex-row flex-wrap gap-2 border-t border-code-line/35 bg-code-surface ps-5 pe-[calc(1.25rem+env(safe-area-inset-right))] pt-3 pb-[max(1rem,env(safe-area-inset-bottom))] sm:ps-6 sm:pe-[calc(1.5rem+env(safe-area-inset-right))]">
					{missing.length && !endBeforeStart && !noAllowedTypes && !typesUnavailable ? (
						<p className="basis-full text-xs text-muted-foreground" aria-live="polite">Add {listOf(missing)} to create the event.</p>
					) : null}
					<Button type="button" variant="outline" className="h-11 flex-1 sm:flex-none" onClick={() => changeOpen(false)} disabled={pending}>
						Cancel
					</Button>
					<Button type="button" className="h-11 flex-1 sm:flex-none" onClick={submit} disabled={pending || !canSubmit}>
						{pending ? "Creating…" : "Create event"}
					</Button>
				</SheetFooter>
			</SheetContent>
		</Sheet>
	);
}

function listOf(parts: string[]): string {
	return parts.length < 2 ? parts.join("") : `${parts.slice(0, -1).join(", ")} and ${parts.at(-1)}`;
}
