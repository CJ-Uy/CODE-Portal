import Link from "next/link";
import { ArrowRight, Check, CircleCheck, X } from "lucide-react";
import { Badge } from "@/components/codeponents/badge";
import { Button } from "@/components/codeponents/button";
import { Card, CardContent } from "@/components/codeponents/card";
import { Item, ItemActions, ItemContent, ItemDescription, ItemTitle } from "@/components/codeponents/item";
import { ProgressRing } from "@/components/codeponents/progress-ring";
import type { PendingShare } from "@/db/repositories/retention";
import { formatPoints, quantizePoints } from "@/lib/points";
import type { RetentionPart, RetentionProgress, RetentionSlot, RetentionStatus } from "@/lib/retention-parts";
import { cn } from "@/lib/utils";

export const STATUS_LABEL: Record<RetentionStatus, string> = {
	retained: "Retained",
	on_track: "On track",
	not_retained: "Not retained",
};

/** The pale-blue hatch that marks points a member can still unlock by answering a feedback form. */
export const PENDING_HATCH = { backgroundImage: "repeating-linear-gradient(135deg, var(--code-ring) 0 2px, transparent 2px 6px)" };

export function shortDate(date: Date): string {
	return date.toLocaleDateString("en-US", { month: "short", day: "numeric", timeZone: "Asia/Manila" });
}

function dateTime(date: Date): string {
	return date.toLocaleString("en-US", { month: "short", day: "numeric", hour: "numeric", minute: "2-digit", timeZone: "Asia/Manila" });
}

const pendingTotal = (progress: RetentionProgress) =>
	progress.parts.reduce((sum, part) => sum + part.slots.reduce((inner, slot) => inner + (slot.state === "open" ? slot.pending : 0), 0), 0);

function RequirementRing({ label, slots, compact, overall }: { label: string; slots: RetentionSlot[]; compact: boolean; overall: boolean }) {
	const points = quantizePoints(slots.reduce((sum, slot) => sum + slot.counted, 0));
	const upcoming = slots.every((slot) => slot.state === "upcoming");
	const size = overall ? (compact ? 80 : 128) : (compact ? 56 : 80);
	return (
		<div className="grid min-w-0 content-start justify-items-center gap-2 text-center">
			<ProgressRing
				value={points}
				max={slots.length}
				label={`${label} retention points`}
				size={size}
				strokeWidth={8}
				showValue={false}
				animateOnMount={false}
				center={
					<span className={cn("font-semibold tabular-nums text-code-ink", overall ? compact ? "text-lg" : "text-2xl sm:text-3xl" : compact ? "text-xs" : "text-base sm:text-lg")}>
						{formatPoints(points)}<span className="text-xs font-normal text-code-muted">/{slots.length}</span>
					</span>
				}
			/>
			<div className="min-w-0">
				<p className="text-sm font-semibold text-code-ink">{label}</p>
				{upcoming ? <p className="mt-0.5 text-xs text-code-muted">Opens {shortDate(slots[0].startsAt)}</p> : null}
			</div>
		</div>
	);
}

/** Completed requirements first, then the retention status and next deadline. */
/** plain drops the lines spoken to the member ("Nice work"), for officers reading someone else's progress. */
export function RetentionVerdict({
	progress,
	termName,
	compact = false,
	plain = false,
	showHeadline = true,
	showPending = true,
}: {
	progress: RetentionProgress;
	termName?: string;
	compact?: boolean;
	plain?: boolean;
	showHeadline?: boolean;
	showPending?: boolean;
}) {
	const deadline = progress.nextDeadline;
	const waiting = pendingTotal(progress);
	const semestral = progress.parts.filter((part) => part.period === "semester");
	const groups = [
		{ label: "Overall", slots: progress.parts.flatMap((part) => part.slots) },
		...["1st semester", "2nd semester"].map((label, index) => ({ label, slots: semestral.flatMap((part) => part.slots.slice(index, index + 1)) })),
	].filter((group) => group.slots.length > 0);
	return (
		<div className="grid min-w-0 gap-3">
			{showHeadline ? (
				<div className="grid min-w-0 gap-1">
					<p className={cn("font-semibold tabular-nums text-pretty", compact ? "text-lg" : "text-xl sm:text-2xl")}>
						{progress.met} of {progress.required} requirements met
					</p>
					{termName ? <p className="text-sm text-code-muted [overflow-wrap:anywhere]">{termName}</p> : null}
				</div>
			) : null}
			{groups.length > 0 ? (
				<div className="grid min-w-0 max-w-md grid-cols-[minmax(0,1.25fr)_repeat(2,minmax(0,1fr))] items-center gap-3 py-1">
					{groups.map((group, index) => <RequirementRing key={group.label} {...group} compact={compact} overall={index === 0} />)}
				</div>
			) : null}
			<p className="flex min-w-0 items-start gap-2 text-sm">
				{progress.status === "retained" ? <CircleCheck className="size-4 shrink-0 text-code-positive" aria-hidden /> : null}
				<span>
			<Badge
				tone={progress.status === "retained" ? "positive" : progress.status === "on_track" ? "info" : "danger"}
				appearance="minimal"
					className="min-h-0 text-sm font-semibold"
			>
				{STATUS_LABEL[progress.status]}.
			</Badge>
					{progress.status === "on_track" ? <span className="text-code-muted"> No requirements missed.</span> : null}
					{progress.missed > 0 ? <span className="text-code-muted"> {progress.missed} missed.</span> : null}
				</span>
			</p>
			{progress.status === "on_track" ? (
				deadline ? (
					<p className="min-w-0 text-sm text-code-muted [overflow-wrap:anywhere]">
						<span className="font-medium text-code-ink">Next deadline {shortDate(deadline.at)}:</span>{" "}
						{compact ? `${deadline.parts.length} ${deadline.parts.length === 1 ? "part" : "parts"} still open` : deadline.parts.join(", ")}
					</p>
				) : null
			) : plain ? null : (
				<p className="text-sm text-code-muted">
					{progress.status === "retained"
						? "Every requirement is met for this school year. Nice work."
						: "A requirement closed before it was met. If a record is missing, an officer can add it."}
				</p>
			)}
			{compact && showPending && waiting > 0 ? (
				<p className="flex min-w-0 items-center gap-2 text-sm">
					<span className="size-3 shrink-0 rounded-sm border border-code-ring/60" style={PENDING_HATCH} aria-hidden />
					<span>
						<span className="font-medium tabular-nums">+{formatPoints(waiting)}</span> waiting on your feedback forms
					</span>
				</p>
			) : null}
		</div>
	);
}

function SlotCell({ slot, spans, pendingHref }: { slot: RetentionSlot; spans: boolean; pendingHref?: string }) {
	const open = Math.max(0, 1 - slot.counted);
	const pending = Math.min(slot.pending, open);
	const met = slot.state === "met";
	if (slot.state === "upcoming") {
		return (
			<div className={cn("min-h-32 min-w-0 rounded-lg border border-dashed border-code-line/50 p-3 text-sm text-code-muted md:min-h-24", spans ? "col-span-2" : "col-span-1")}>
				Opens {shortDate(slot.startsAt)}
			</div>
		);
	}
	return (
		<div
			className={cn(
				"grid min-h-32 min-w-0 content-start gap-2 rounded-lg border p-3 md:min-h-24",
				spans ? "col-span-2" : "col-span-1",
				met ? "border-code-accent bg-code-accent text-code-accent-foreground" : slot.state === "missed" ? "border-code-line/35 bg-code-quiet/40" : "border-code-line/35 bg-code-surface",
			)}
		>
			<div className="flex min-w-0 flex-wrap items-baseline justify-between gap-x-2 gap-y-0.5">
				<span className={cn("flex min-w-0 items-center gap-1.5 text-sm font-semibold tabular-nums", met ? "text-code-accent-foreground" : "text-code-ink")}>
					{met ? <Check className="size-4 shrink-0" aria-hidden /> : null}
					{slot.state === "missed" ? <X className="size-4 shrink-0 text-code-muted" aria-hidden /> : null}
					{met ? "Met" : slot.state === "missed" ? "Missed" : `${formatPoints(slot.counted)} of 1`}
				</span>
				{met ? null : <span className="text-xs text-code-muted">Counts until {shortDate(slot.countsUntil)}</span>}
			</div>
			{/* A met cell is its own full bar. */}
			{met ? null : (
				<div
					className="flex h-2 overflow-hidden rounded-full bg-code-quiet"
					role="meter"
					aria-label={`${slot.label} progress`}
					aria-valuemin={0}
					aria-valuemax={1}
					aria-valuenow={slot.counted}
					aria-valuetext={`${formatPoints(slot.counted)} of 1 point`}
				>
					<div className={cn("h-full", slot.state === "missed" ? "bg-code-muted/30" : "bg-code-accent")} style={{ width: `${slot.counted * 100}%` }} />
					{pending > 0 ? <div className="h-full" style={{ ...PENDING_HATCH, width: `${pending * 100}%` }} /> : null}
				</div>
			)}
			{slot.overflow > 0 || pending > 0 || slot.state === "missed" ? (
				<div className="flex min-w-0 flex-wrap gap-1.5 text-xs">
					{pending > 0 ? (
						pendingHref ? (
							<a
								href={pendingHref}
								className="inline-flex items-center gap-1.5 font-medium text-code-accent underline-offset-4 hover:underline focus-visible:rounded-sm focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-code-ring"
							>
								<span className="size-3 shrink-0 rounded-sm border border-code-ring/60" style={PENDING_HATCH} aria-hidden />+{formatPoints(pending)} after the form
							</a>
						) : (
							<span className="inline-flex items-center gap-1.5 font-medium">
								<span className="size-3 shrink-0 rounded-sm border border-code-ring/60" style={PENDING_HATCH} aria-hidden />+{formatPoints(pending)} after the form
							</span>
						)
					) : null}
					{slot.overflow > 0 ? (
						<span className={cn("rounded-sm border border-dashed px-1.5 py-0.5", met ? "border-code-accent-foreground/50 text-code-accent-foreground/85" : "border-code-line text-code-muted")}>
							+{formatPoints(slot.overflow)} extra, not counted
						</span>
					) : null}
					{slot.state === "missed" ? <span className="text-code-muted">Closed at {formatPoints(Math.max(0, slot.earned))} of 1</span> : null}
				</div>
			) : null}
		</div>
	);
}

export type NextEvent = { eventId: string; title: string; startsAt: Date };

/**
 * The report card: two semester columns, a row per part. A yearly part's cell spans both columns. Below md the part
 * name moves above its cells and the two columns stay.
 */
export function RetentionGrid({ progress, nextEvents, pendingHref }: { progress: RetentionProgress; nextEvents?: Map<string, NextEvent>; pendingHref?: string }) {
	const yearly = progress.parts.filter((part) => part.period === "year");
	const semestral = progress.parts.filter((part) => part.period === "semester");
	const [firstSemester, secondSemester] = semestral[0]?.slots ?? [];
	const row = (part: RetentionPart) => {
		const due = part.slots.some((slot) => slot.state === "open");
		const next = due ? nextEvents?.get(part.pointTypeId) : undefined;
		return (
			<div key={part.pointTypeId} className="col-span-2 grid min-w-0 grid-cols-2 gap-2 md:col-span-3 md:grid-cols-subgrid">
				<div className="col-span-2 min-w-0 md:col-span-1 md:pt-2">
					<p className="min-w-0 text-sm font-semibold [overflow-wrap:anywhere]">{part.label}</p>
					{next ? (
						<Link
							href={`/portal/calendar/${next.eventId}`}
							className="mt-0.5 inline-flex max-w-full items-center gap-1 text-xs font-medium text-code-accent underline-offset-4 hover:underline focus-visible:rounded-sm focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-code-ring"
						>
							<span className="min-w-0 truncate">
								Next: {next.title}, {shortDate(next.startsAt)}
							</span>
							<ArrowRight className="size-3 shrink-0" aria-hidden />
						</Link>
					) : null}
				</div>
				{part.slots.map((slot) => (
					<SlotCell key={slot.key} slot={slot} spans={part.period === "year"} pendingHref={pendingHref} />
				))}
			</div>
		);
	};
	const groupHeading = (title: string, note: string) => (
		<div className="col-span-2 mt-3 flex min-w-0 flex-wrap items-baseline justify-between gap-x-3 border-b border-code-line/35 pb-1.5 md:col-span-3">
			<h3 className="font-sans font-semibold text-lg">{title}</h3>
			<p className="text-xs text-code-muted">{note}</p>
		</div>
	);
	return (
		<div className="grid min-w-0 grid-cols-2 gap-x-2 gap-y-3 md:grid-cols-[minmax(0,13rem)_minmax(0,1fr)_minmax(0,1fr)] md:gap-x-3">
			{firstSemester && secondSemester ? (
				<div className="col-span-2 grid min-w-0 grid-cols-2 gap-2 pb-1 text-xs text-code-muted md:col-span-3 md:grid-cols-subgrid">
					<span className="hidden md:block" />
					<p className="min-w-0">
						<span className="block text-sm font-semibold text-code-ink">1st semester</span>
						{shortDate(firstSemester.startsAt)} to {shortDate(firstSemester.countsUntil)}
					</p>
					<p className="min-w-0">
						<span className="block text-sm font-semibold text-code-ink">2nd semester</span>
						{shortDate(secondSemester.startsAt)} to {shortDate(secondSemester.countsUntil)}
					</p>
				</div>
			) : null}
			{yearly.length > 0 ? groupHeading("Once this school year", "1 point, any time") : null}
			{yearly.map(row)}
			{semestral.length > 0 ? groupHeading("Once each semester", "1 point in each") : null}
			{semestral.map(row)}
		</div>
	);
}

/** Forms whose answer still owes the member the rest of an event's points, one row per event. */
export function PendingFeedback({ shares }: { shares: PendingShare[] }) {
	const events = Array.from(
		shares.reduce((map, share) => map.set(share.eventId, [...(map.get(share.eventId) ?? []), share]), new Map<string, PendingShare[]>()).values(),
	);
	if (events.length === 0) return null;
	const total = shares.reduce((sum, share) => sum + share.points, 0);
	return (
		<section id="pending-feedback" aria-labelledby="pending-feedback-heading" className="min-w-0 scroll-mt-24">
			<Card className="border border-code-ring/45 bg-code-surface">
				<CardContent className="grid min-w-0 gap-3 p-4">
					<div className="min-w-0">
						<div className="flex min-w-0 items-baseline justify-between gap-3">
							<h2 id="pending-feedback-heading" className="font-sans font-semibold text-xl text-code-ink">
								Feedback forms waiting on you
							</h2>
							<Badge tone="info" appearance="tinted" className="shrink-0 font-semibold tabular-nums">+{formatPoints(total)}</Badge>
						</div>
						<p className="mt-1 text-sm text-code-muted">Check-in gave you 75%. Answer before the form closes to get the rest.</p>
					</div>
					<ul className="grid min-w-0 divide-y divide-code-line/25 border-t border-code-line/25">
						{events.map((rows) => {
							const [first] = rows;
							return (
								<li key={first.eventId}>
									<Item size="sm" className="min-h-0 items-center rounded-none px-0 py-3">
										<ItemContent>
											<ItemTitle className="whitespace-normal [overflow-wrap:anywhere] text-code-ink">{first.eventTitle}</ItemTitle>
											<ItemDescription className="[overflow-wrap:anywhere]">
												{rows.map((row) => `+${formatPoints(row.points)} ${row.pointTypeLabel}`).join(", ")}
												{" · "}
												{first.surveyStatus === "draft" ? "Opens after the event" : first.closesAt ? `Closes ${dateTime(first.closesAt)}` : "Open now"}
											</ItemDescription>
										</ItemContent>
										{first.surveyStatus === "running" ? (
											<ItemActions>
												<Button asChild className="min-h-11 sm:min-h-9">
													<Link href={`/portal/surveys/${first.surveyId}`}>
														Answer
														<ArrowRight className="size-4" aria-hidden />
													</Link>
												</Button>
											</ItemActions>
										) : null}
									</Item>
								</li>
							);
						})}
					</ul>
				</CardContent>
			</Card>
		</section>
	);
}
