"use client";

import { useState, type ReactNode } from "react";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { ArrowRight, CalendarX2, ChevronRight, SearchX, type LucideIcon } from "lucide-react";
import { Button } from "@/components/codeponents/button";
import { Card } from "@/components/codeponents/card";
import { EmptyState as CodeEmptyState, EmptyStateAction, EmptyStateDescription, EmptyStateIcon, EmptyStateTitle } from "@/components/codeponents/empty-state";
import { EventListItem as CodeEventListItem } from "@/components/codeponents/event-list-item";
import { ListToolbar } from "@/components/codeponents/list-toolbar";
import { NativeSelect } from "@/components/codeponents/native-select";
import { type EventTypeRow, labelFor } from "@/db/repositories/eventTypeRules";
import { formatEventRange, formatUtc8Time, toLocalDate } from "@/lib/date-slots";
import { inclusiveEndDate } from "@/lib/calendar";
import { cn } from "@/lib/utils";

export type EventListItem = {
	id: string;
	title: string;
	type: string;
	place: string;
	startsAt: Date;
	endsAt: Date | null;
	allDay: boolean;
	readOnly: boolean;
	myRole: "owner" | "admin" | "scanner" | null;
	canModerate: boolean;
	/** The viewer's RSVP is "going". */
	going: boolean;
	/** The viewer was checked in. */
	attended: boolean;
};

const ROLE_LABEL: Record<NonNullable<EventListItem["myRole"]>, string> = {
	owner: "Hosting",
	admin: "Managing",
	scanner: "Scanning",
};

function timeRange(start: Date, end: Date | null, allDay: boolean): string {
	// Multi-day and all-day events need the span, not just clock times, or a three-day event reads
	// as if it were over by the afternoon.
	if (allDay || (end && toLocalDate(start) !== toLocalDate(new Date(end.getTime() - 1)))) {
		return formatEventRange(start, end, allDay);
	}
	const t = formatUtc8Time;
	return end ? `${t(start)} - ${t(end)}` : t(start);
}

/** EventListItem formats with the browser's local zone. Give it a Date whose local fields are Manila time. */
function asManilaWallTime(date: Date): Date {
	const parts = new Intl.DateTimeFormat("en-CA", {
		timeZone: "Asia/Manila",
		year: "numeric",
		month: "2-digit",
		day: "2-digit",
		hour: "2-digit",
		minute: "2-digit",
		second: "2-digit",
		hourCycle: "h23",
	}).formatToParts(date);
	const part = (type: Intl.DateTimeFormatPartTypes) => Number(parts.find((item) => item.type === type)?.value);
	return new Date(part("year"), part("month") - 1, part("day"), part("hour"), part("minute"), part("second"), date.getMilliseconds());
}

function formatEventDay(iso: string): string {
	const [year, month, day] = iso.split("-").map(Number);
	return new Intl.DateTimeFormat("en-PH", { month: "short", day: "numeric", timeZone: "UTC" }).format(
		new Date(Date.UTC(year, month - 1, day, 12)),
	);
}

function EventEmptyState({ icon: Icon, title, description, action }: { icon: LucideIcon; title: string; description: string; action?: ReactNode }) {
	return (
		<CodeEmptyState className="rounded-xl border border-code-line/30 bg-code-surface">
			<EmptyStateIcon><Icon /></EmptyStateIcon>
			<EmptyStateTitle>{title}</EmptyStateTitle>
			<EmptyStateDescription>{description}</EmptyStateDescription>
			{action ? <EmptyStateAction>{action}</EmptyStateAction> : null}
		</CodeEmptyState>
	);
}

function Row({ event, types }: { event: EventListItem; types: EventTypeRow[] }) {
	const manage = event.myRole === "owner" || event.myRole === "admin" || event.canModerate;
	const category = event.type === "official" ? undefined : labelFor(types, event.type);
	const endDate = event.endsAt ? inclusiveEndDate(event.startsAt, event.endsAt) : toLocalDate(event.startsAt);
	const spansDays = endDate > toLocalDate(event.startsAt);
	const status = event.attended ? "Attended" : event.going ? "Going" : event.readOnly ? "Informational" : null;
	const role = event.myRole ? ROLE_LABEL[event.myRole] : event.canModerate ? "Moderating" : null;
	const supportingDetails = [
		role,
		status,
		spansDays ? `Through ${formatEventDay(endDate)}` : null,
	].filter(Boolean).join(" · ");
	const action = (
		<span className="flex items-center gap-1 text-[11px] font-medium text-code-muted">
			{manage ? <span className="hidden sm:inline">Manage</span> : null}
			<ArrowRight className="size-3.5" aria-hidden />
		</span>
	);
	return (
		<Link
			href={`/portal/calendar/${event.id}`}
			aria-label={`${event.title}, ${timeRange(event.startsAt, event.endsAt, event.allDay)}, ${event.place}`}
			className="block rounded-lg outline-none transition-colors hover:bg-code-quiet/25 focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-code-ring/60"
		>
			<CodeEventListItem
				title={event.title}
				start={asManilaWallTime(event.startsAt)}
				end={event.endsAt ? asManilaWallTime(event.endsAt) : undefined}
				date={asManilaWallTime(event.startsAt)}
				allDay={event.allDay}
				category={category}
				location={event.place}
				description={supportingDetails || undefined}
				action={action}
				className={cn("px-3 py-3", event.endsAt && inclusiveEndDate(event.startsAt, event.endsAt) < toLocalDate(new Date()) && "opacity-60")}
			/>
		</Link>
	);
}

function Rows({ events, types }: { events: EventListItem[]; types: EventTypeRow[] }) {
	return (
		<Card className="overflow-hidden border border-code-line/25 p-1 shadow-none">
			<ul className="divide-y divide-code-line/20">
				{events.map((event) => (
					<li key={event.id}>
						<Row event={event} types={types} />
					</li>
				))}
			</ul>
		</Card>
	);
}

function Section({ title, events, types, emptyMessage }: { title: string; events: EventListItem[]; types: EventTypeRow[]; emptyMessage: string }) {
	return (
		<section className="grid gap-2" aria-labelledby={`events-${title.toLowerCase()}`}>
			<h2 id={`events-${title.toLowerCase()}`} className="font-heading font-normal text-code-compact leading-snug tracking-normal text-code-ink">{title}</h2>
			{events.length ? <Rows events={events} types={types} /> : <p className="text-sm text-muted-foreground">{emptyMessage}</p>}
		</section>
	);
}

export function groupEventsByTime(events: EventListItem[], now = new Date()) {
	const today = toLocalDate(now);
	const current: EventListItem[] = [];
	const upcoming: EventListItem[] = [];
	const past: EventListItem[] = [];
	for (const event of events) {
		if (inclusiveEndDate(event.startsAt, event.endsAt) < today) past.push(event);
		else if (toLocalDate(event.startsAt) > today) upcoming.push(event);
		else current.push(event);
	}
	const byStart = (a: EventListItem, b: EventListItem) => a.startsAt.getTime() - b.startsAt.getTime();
	current.sort(byStart);
	upcoming.sort(byStart);
	past.sort((a, b) => (b.endsAt ?? b.startsAt).getTime() - (a.endsAt ?? a.startsAt).getTime());
	return { current, upcoming, past };
}

const SHOW_OPTIONS = [
	{ value: "", label: "All events" },
	{ value: "going", label: "I'm going" },
	{ value: "attended", label: "I attended" },
	{ value: "hosting", label: "I'm hosting" },
] as const;
export type EventShow = (typeof SHOW_OPTIONS)[number]["value"];
export type EventFilters = { q: string; type: string; show: EventShow };

function parseShow(value: string | null): EventShow {
	return SHOW_OPTIONS.find((option) => option.value === value)?.value ?? "";
}

/**
 * Every word of the query must appear in the title, place or type label, in any order, so
 * "debrief bel" finds "Debrief" held in Bellarmine. An empty type means every type.
 */
export function filterEvents(events: EventListItem[], filters: EventFilters, types: EventTypeRow[]): EventListItem[] {
	const words = filters.q.toLowerCase().split(/\s+/).filter(Boolean);
	return events.filter((event) => {
		if (filters.type && event.type !== filters.type) return false;
		if (filters.show === "going" && !event.going) return false;
		if (filters.show === "attended" && !event.attended) return false;
		// Hosting means created it. Moderators read as "admin" on every event, so staff roles can't narrow anything for them.
		if (filters.show === "hosting" && event.myRole !== "owner") return false;
		if (!words.length) return true;
		const haystack = `${event.title} ${event.place} ${labelFor(types, event.type)}`.toLowerCase();
		return words.every((word) => haystack.includes(word));
	});
}

export function EventsList({ events, types, loadFailed = false }: { events: EventListItem[]; types: EventTypeRow[]; loadFailed?: boolean }) {
	if (loadFailed) {
		return <EventEmptyState icon={CalendarX2} title="Could not load events" description="Refresh the page to try again." />;
	}
	if (events.length === 0) {
		return (
			<EventEmptyState
				icon={CalendarX2}
				title="No events yet"
				description="Events will appear here when they are published."
			/>
		);
	}

	return <FilteredEvents events={events} types={types} />;
}

/**
 * Filtering runs in the browser over the already-loaded history, so results update per keystroke.
 * The filters mirror into the URL with replaceState, so Back from an event lands on the same search.
 */
function FilteredEvents({ events, types }: { events: EventListItem[]; types: EventTypeRow[] }) {
	const params = useSearchParams();
	const [filters, setFilters] = useState<EventFilters>(() => ({
		q: params.get("q") ?? "",
		type: params.get("type") ?? "",
		show: parseShow(params.get("show")),
	}));
	const update = (patch: Partial<EventFilters>) => {
		const next = { ...filters, ...patch };
		setFilters(next);
		const url = new URL(window.location.href);
		for (const [key, value] of [["q", next.q], ["type", next.type], ["show", next.show]] as const) {
			if (value) url.searchParams.set(key, value);
			else url.searchParams.delete(key);
		}
		window.history.replaceState(null, "", url);
	};

	// Offer only the types that have events, so no choice leads to an empty list.
	const typeOptions = types.filter((type) => events.some((event) => event.type === type.type));
	const filtering = Boolean(filters.q.trim() || filters.type || filters.show);
	const shown = filterEvents(events, filters, types);
	const { current, upcoming, past } = groupEventsByTime(shown);

	return (
		<div className="grid gap-5">
			<ListToolbar
				aria-label="Event filters"
				search={{
					value: filters.q,
					label: "Search events",
					placeholder: "Search by name or place",
					onValueChange: (q) => update({ q }),
				}}
				filters={
					<>
						{typeOptions.length > 1 ? (
							<NativeSelect aria-label="Event type" id="event-type" value={filters.type} onChange={(e) => update({ type: e.target.value })} className="h-11 w-auto min-w-0 max-w-full">
								<option value="">All types</option>
								{typeOptions.map((type) => (
									<option key={type.type} value={type.type}>{labelFor(types, type.type)}</option>
								))}
							</NativeSelect>
						) : null}
						<NativeSelect aria-label="Show events" id="event-show" value={filters.show} onChange={(e) => update({ show: parseShow(e.target.value) })} className="h-11 w-auto min-w-0 max-w-full">
							{SHOW_OPTIONS.map((option) => (
								<option key={option.value} value={option.value}>{option.label}</option>
							))}
						</NativeSelect>
					</>
				}
				activeFilters={filtering ? <span aria-live="polite">{shown.length} {shown.length === 1 ? "event matches" : "events match"}</span> : null}
				onClearFilters={filtering ? () => update({ q: "", type: "", show: "" }) : undefined}
			/>

			{filtering && shown.length === 0 ? (
				<EventEmptyState
					icon={SearchX}
					title="No events match"
					description="Try fewer words, another type, or All events."
					action={
						<Button type="button" variant="outline" onClick={() => update({ q: "", type: "", show: "" })}>
							Clear filters
						</Button>
					}
				/>
			) : (
				<Sections current={current} upcoming={upcoming} past={past} types={types} filtering={filtering} />
			)}
		</div>
	);
}

function Sections({
	current,
	upcoming,
	past,
	types,
	filtering,
}: ReturnType<typeof groupEventsByTime> & { types: EventTypeRow[]; filtering: boolean }) {
	return (
		<>
			<Section title="Today" events={current} types={types} emptyMessage={filtering ? "No matches today." : "Nothing scheduled today."} />
			<Section title="Upcoming" events={upcoming} types={types} emptyMessage={filtering ? "No upcoming matches." : "Nothing else coming up yet."} />
			{/* Past events grow every week; they stay one tap away instead of lengthening the page. */}
			{past.length ? (
				// A search usually hunts for something already over, so matches in Past start open.
				<details className="group grid gap-2" open={filtering}>
					<summary className="flex min-h-11 w-fit cursor-pointer list-none items-center gap-1.5 rounded-md text-sm font-medium text-muted-foreground hover:text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring [&::-webkit-details-marker]:hidden">
						<ChevronRight className="size-4 transition-transform group-open:rotate-90" aria-hidden />
						Past events ({past.length})
					</summary>
					<div className="mt-2">
						<Rows events={past} types={types} />
					</div>
				</details>
			) : null}
		</>
	);
}
