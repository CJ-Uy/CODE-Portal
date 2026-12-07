import Link from "next/link";
import { ArrowRight, type LucideIcon } from "lucide-react";
import { Progress } from "@/components/codeponents/progress";
import type { OverviewSummary } from "@/db/repositories/overview";
import { MetricCard as CodeMetricCard } from "@/components/codeponents/metric-card";

export function MetricCard({
	label,
	value,
	description,
	icon: Icon,
}: {
	label: string;
	value: string;
	description: string;
	icon: LucideIcon;
}) {
	return (
		<CodeMetricCard
			label={label}
			value={value}
			comparison={description}
			visual={<Icon className="size-5" aria-hidden />}
		/>
	);
}

export function RetentionProgress({ retention }: { retention: OverviewSummary["retention"] }) {
	if (!retention || retention.progress.required === 0) {
		return <p className="text-sm leading-5 text-code-muted">No school year is running, so there is nothing to track yet.</p>;
	}
	const { progress } = retention;
	const actionLabel = retention.progress.status === "retained"
		? "View your retention record"
		: retention.progress.status === "not_retained"
			? "Review your retention record"
			: "See what you still need";
	const statusClass = progress.status === "retained" ? "text-code-positive" : progress.status === "on_track" ? "text-code-accent" : "text-code-danger";
	const statusLabel = progress.status === "retained" ? "Retained" : progress.status === "on_track" ? "On track" : "Not retained";
	const openParts = progress.parts.filter((part) => part.slots.some((slot) => slot.state === "open"));
	const nextOpening = progress.parts
		.flatMap((part) => part.slots.filter((slot) => slot.state === "upcoming").map((slot) => ({ part, slot })))
		.sort((a, b) => a.slot.startsAt.getTime() - b.slot.startsAt.getTime())[0];
	const dateLabel = (date: Date) => new Intl.DateTimeFormat("en-PH", {
		month: "short",
		day: "numeric",
		timeZone: "Asia/Manila",
	}).format(date);
	const progressDescription = progress.status === "retained"
		? "All requirements are complete for this school year."
		: progress.status === "not_retained"
			? `${progress.missed} ${progress.missed === 1 ? "requirement was" : "requirements were"} missed.`
			: openParts.length && progress.nextDeadline
				? `Next deadline ${dateLabel(progress.nextDeadline.at)}${progress.nextDeadline.parts.length ? ` · ${progress.nextDeadline.parts.join(", ")}` : ""}`
				: nextOpening
					? `${nextOpening.part.label} opens ${dateLabel(nextOpening.slot.startsAt)}`
					: "Your requirements are on track.";
	return (
		<div className="grid gap-4">
			<div className="grid gap-2">
				<div className="flex min-w-0 flex-wrap items-center justify-between gap-x-3 gap-y-2">
					<p className="text-code-body leading-6 font-medium tabular-nums text-code-ink">
						{progress.met} of {progress.required} requirements met
					</p>
					<span className={`shrink-0 text-sm leading-5 font-medium ${statusClass}`}>{statusLabel}</span>
				</div>
				<Progress
					value={progress.met}
					max={progress.required}
					aria-label="Retention requirements completed"
					aria-valuetext={`${progress.met} of ${progress.required} requirements met. ${statusLabel}.`}
					className="h-2"
				/>
				<p className="text-sm leading-5 text-code-muted">{progressDescription}</p>
			</div>
			<ul aria-label="Retention requirements by part" className="grid divide-y divide-code-line/35">
				{progress.parts.map((part) => {
					const met = part.slots.filter((slot) => slot.state === "met").length;
					return (
						<li key={part.pointTypeId} className="grid gap-2 py-3 first:pt-0 last:pb-0">
							<div className="flex min-w-0 items-center justify-between gap-3 text-sm leading-5">
								<h3 className="min-w-0 [overflow-wrap:anywhere] font-heading text-lg leading-snug font-normal tracking-normal text-code-ink">{part.label}</h3>
								<span className="shrink-0 tabular-nums text-code-muted">{met} of {part.slots.length}</span>
							</div>
							<ul className="flex min-w-0 flex-wrap gap-x-3 gap-y-2 p-0">
								{part.slots.map((slot) => {
									const stateLabel = slot.state === "met" ? "Complete" : slot.state === "open" ? "Open" : slot.state === "missed" ? "Missed" : "Upcoming";
									const stateClass = slot.state === "met" ? "text-code-positive" : slot.state === "missed" ? "text-code-danger" : slot.state === "open" ? "text-code-accent" : "text-code-muted";
									return (
										<li key={slot.key} className="inline-flex min-w-0 flex-wrap items-baseline gap-x-1.5 text-sm leading-5">
											<span className="min-w-0 [overflow-wrap:anywhere] text-code-muted">{slot.label}</span>
											<span className={stateClass}>{stateLabel}</span>
										</li>
									);
								})}
							</ul>
						</li>
					);
				})}
			</ul>
			<Link href="/portal/retention" className="inline-flex min-h-10 w-fit items-center gap-1 text-sm font-medium text-accent underline-offset-4 hover:underline focus-visible:rounded-sm focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring">
				{actionLabel}
				<ArrowRight className="size-4" aria-hidden />
			</Link>
		</div>
	);
}
