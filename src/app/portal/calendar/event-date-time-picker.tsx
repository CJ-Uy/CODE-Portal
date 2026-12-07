"use client";

import { useId, useState } from "react";
import { Button } from "@/components/codeponents/button";
import { DateTimePicker } from "@/components/codeponents/date-time-picker";
import { Field, FieldLabel } from "@/components/codeponents/field";
import { deriveEnd } from "@/lib/date-slots";
import { dateFromManilaInput, manilaInputFromDate } from "./event-form-date";

const DURATIONS = [
	{ label: "30 minutes", short: "30m", minutes: 30 },
	{ label: "1 hour", short: "1h", minutes: 60 },
	{ label: "2 hours", short: "2h", minutes: 120 },
	{ label: "3 hours", short: "3h", minutes: 180 },
];

export function EventDateTimePicker({
	startsAt,
	endsAt,
	onChange,
}: {
	startsAt: string;
	endsAt: string;
	onChange: (next: { startsAt: string; endsAt: string }) => void;
}) {
	const id = useId();
	const [custom, setCustom] = useState(
		() => Boolean(startsAt && endsAt) && !DURATIONS.some(({ minutes }) => deriveEnd(startsAt, minutes) === endsAt),
	);
	const startValue = dateFromManilaInput(startsAt);
	const endValue = dateFromManilaInput(endsAt);
	const activeDuration = DURATIONS.find(({ minutes }) => startsAt && endsAt && deriveEnd(startsAt, minutes) === endsAt);
	const sameDayEnd = startsAt.slice(0, 10) === endsAt.slice(0, 10);
	const endSummary = endValue
		? new Intl.DateTimeFormat("en-PH", sameDayEnd
			? { hour: "numeric", minute: "2-digit" }
			: { month: "short", day: "numeric", hour: "numeric", minute: "2-digit" },
		).format(endValue)
		: null;

	function updateStart(next: Date | null) {
		const nextStart = next ? manilaInputFromDate(next) : "";
		const duration = activeDuration?.minutes ?? 60;
		onChange({
			startsAt: nextStart,
			endsAt: custom ? endsAt : nextStart ? deriveEnd(nextStart, duration) : "",
		});
	}

	return (
		<div className="grid gap-3">
			<Field>
				<FieldLabel id={`${id}-start-label`}>Starts</FieldLabel>
				<DateTimePicker
					aria-labelledby={`${id}-start-label`}
					compact
					locale="en-PH"
					value={startValue}
					onValueChange={updateStart}
				/>
			</Field>

			<Field>
				<div className="mb-1 flex flex-wrap items-baseline justify-between gap-x-3 gap-y-1">
					<FieldLabel id={`${id}-duration-label`}>Duration</FieldLabel>
					<p className="m-0 text-xs text-code-muted tabular-nums" aria-live="polite">
						{endSummary ? `Ends ${endSummary}` : "Pick a start time"}
					</p>
				</div>
				<div role="group" aria-labelledby={`${id}-duration-label`} className="flex flex-wrap gap-1.5">
					{DURATIONS.map((duration) => {
						const selected = !custom && activeDuration?.minutes === duration.minutes;
						return (
							<Button
								key={duration.minutes}
								type="button"
								size="sm"
								variant={selected ? "secondary" : "outline"}
								aria-pressed={selected}
								onClick={() => {
									setCustom(false);
									if (startsAt) onChange({ startsAt, endsAt: deriveEnd(startsAt, duration.minutes) });
								}}
							>
								<span className="sr-only">{duration.label}</span>
								<span aria-hidden="true">{duration.short}</span>
							</Button>
						);
					})}
					<Button type="button" size="sm" variant={custom ? "secondary" : "outline"} aria-pressed={custom} onClick={() => setCustom(true)}>
						Custom
					</Button>
				</div>
			</Field>

			{custom ? (
				<Field>
					<FieldLabel id={`${id}-end-label`}>Ends</FieldLabel>
					<DateTimePicker
						aria-labelledby={`${id}-end-label`}
						compact
						locale="en-PH"
						minDate={startValue ?? undefined}
						value={endValue}
						onValueChange={(next) => onChange({ startsAt, endsAt: next ? manilaInputFromDate(next) : "" })}
					/>
				</Field>
			) : null}
		</div>
	);
}
