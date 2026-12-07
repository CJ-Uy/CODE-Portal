import Link from "next/link";
import { CalendarDays, X } from "lucide-react";
import { cn } from "@/lib/utils";
import type { CalendarItem } from "@/lib/calendar";
import { layoutMonthBars, toWeeks, type CalendarBarInput, type LaidOutBar } from "@/lib/calendar-layout";
import { dayViewHref } from "@/lib/calendar-time-grid";
import { colourClasses } from "@/lib/event-type-colours";
import { toLocalDate } from "@/lib/date-slots";
import { formatPoints } from "@/lib/points";
import type { PointsDay } from "@/db/repositories/retention";
import { Badge } from "@/components/codeponents/badge";
import { Button } from "@/components/codeponents/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/codeponents/card";
import { EmptyState, EmptyStateDescription, EmptyStateIcon, EmptyStateTitle } from "@/components/codeponents/empty-state";
import { EventListItem } from "@/components/codeponents/event-list-item";

const WEEKDAYS = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"];
const MONTHS = ["January", "February", "March", "April", "May", "June", "July", "August", "September", "October", "November", "December"];

// Three bars plus a "+N more" line is what fits a 375px cell without the grid growing unbounded.
// Wider screens have the room for five, so "+N more" only appears once a day truly runs out of space.
const MAX_LANES = 3;
const MAX_LANES_WIDE = 5;

function isoFor(year: number, month: number, day: number): string {
	return new Date(Date.UTC(year, month - 1, day)).toISOString().slice(0, 10);
}

function dayDate(iso: string): Date {
	const [year, month, day] = iso.split("-").map(Number);
	return new Date(year, month - 1, day);
}

/** The Codeponents event row formats in the browser zone; supply Manila wall-clock fields. */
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

function sourceLabel(item: CalendarItem): string {
	if (item.source === "birthday") return "Birthday";
	if (item.source === "term_deadline") return "Deadline";
	return "Event";
}

function EventAgendaRow({ item, dateIso = item.date, past = false }: { item: CalendarItem; dateIso?: string; past?: boolean }) {
	const startsOnThisDate = dateIso === item.date;
	const rowIsAllDay = Boolean(item.allDay) || (item.date !== item.endDate && !startsOnThisDate);
	const start = item.startsAt && startsOnThisDate && !item.allDay
		? asManilaWallTime(new Date(item.startsAt))
		: dayDate(dateIso);
	const end = item.endsAt && item.date === item.endDate && !item.allDay
		? asManilaWallTime(new Date(item.endsAt))
		: undefined;
	const spansDays = item.date !== item.endDate;
	const colour = colourClasses(item.colour);
	const action = (
		<div className="flex items-center gap-2">
			<span className={cn("size-2 shrink-0 rounded-full", colour.dot)} aria-hidden="true" />
			{spansDays ? (
				<Badge tone="neutral" appearance="minimal" className="whitespace-nowrap">Through {formatDay(item.endDate, { month: "short", day: "numeric" })}</Badge>
			) : null}
		</div>
	);
	const row = (
		<EventListItem
			title={item.title}
			start={start}
			end={end}
			date={dayDate(dateIso)}
			locale="en-PH"
			allDay={rowIsAllDay}
			category={sourceLabel(item)}
			action={action}
			className={cn("px-3 py-3", past && "opacity-60")}
		/>
	);
	return item.href ? (
		<Link href={item.href} className="block rounded-lg outline-none focus-visible:ring-2 focus-visible:ring-code-ring/60">
			{row}
		</Link>
	) : row;
}

export function CalendarMonth({
	items,
	year,
	month,
	pointsByDay = [],
}: {
	items: CalendarItem[];
	year: number;
	month: number;
	pointsByDay?: PointsDay[];
}) {
	const todayIso = toLocalDate(new Date());
	const pointsFor = new Map(pointsByDay.map((day) => [day.date, day.points]));

	// Sunday-first, matching this grid's own history. date-slots' buildMonthGrid is Monday-first and
	// drives the create-event picker; reusing it here would silently move the week start.
	const firstWeekday = new Date(Date.UTC(year, month - 1, 1)).getUTCDay();
	const daysInMonth = new Date(Date.UTC(year, month, 0)).getUTCDate();
	const cells: (string | null)[] = [
		...Array.from({ length: firstWeekday }, () => null),
		...Array.from({ length: daysInMonth }, (_, i) => isoFor(year, month, i + 1)),
	];
	while (cells.length % 7 !== 0) cells.push(null);

	const weeks = toWeeks(cells);
	const byId = new Map(items.map((item) => [item.id, item]));
	// Packing is first-fit, so lanes 0-2 come out the same whether the cap is three or five. One layout at
	// the wide cap serves both: phones hide lanes 3-4 and count them into their own "+N more".
	const { bars, overflowByDay } = layoutMonthBars(
		items.map((item) => ({ id: item.id, startDate: item.date, endDate: item.endDate })),
		weeks,
		MAX_LANES_WIDE,
	);
	const narrowOverflow = new Map(overflowByDay);
	for (const bar of bars) {
		if (bar.lane < MAX_LANES) continue;
		for (const iso of weeks[bar.weekIndex].slice(bar.startCol - 1, bar.endCol)) {
			if (iso) narrowOverflow.set(iso, (narrowOverflow.get(iso) ?? 0) + 1);
		}
	}

	return (
		<div className="grid gap-5">
		<Card className="overflow-hidden border border-code-line/30 p-0 shadow-none">
			<div className="grid grid-cols-7 border-b border-code-line/25 bg-code-quiet/30">
				{WEEKDAYS.map((day) => (
					<div key={day} className="px-2 py-2 text-center text-xs font-semibold uppercase tracking-wide text-muted-foreground">
						<span className="hidden sm:inline">{day}</span>
						<span className="sm:hidden">{day[0]}</span>
					</div>
				))}
			</div>

			{weeks.map((week, weekIndex) => {
				const weekBars = bars.filter((bar) => bar.weekIndex === weekIndex);
				return (
					<div key={`week-${weekIndex}`} className="relative">
						{/* Day cells carry the borders, the date number, and a spacer sized to the lanes. */}
						<div className="grid grid-cols-7">
							{week.map((iso, cellIndex) => {
								if (!iso) {
									return (
										<div
											key={`blank-${weekIndex}-${cellIndex}`}
													className="min-h-20 border-b border-r border-code-line/25 bg-code-quiet/10 last:border-r-0 sm:min-h-28"
										/>
									);
								}
								const isToday = iso === todayIso;
								const overflow = narrowOverflow.get(iso) ?? 0;
								const overflowWide = overflowByDay.get(iso) ?? 0;
								const dayPoints = pointsFor.get(iso) ?? 0;
								return (
									<div
										key={iso}
										className={cn(
											"min-h-20 border-b border-r border-code-line/25 p-1 sm:min-h-28 sm:p-1.5",
											(cellIndex + 1) % 7 === 0 && "border-r-0",
											isToday && "bg-code-accent-soft/30",
										)}
										// Every earning day states its value for assistive tech and on hover.
										title={dayPoints > 0 ? `${formatPoints(dayPoints)} points on ${iso}` : undefined}
										aria-label={dayPoints > 0 ? `${iso}, ${formatPoints(dayPoints)} points` : undefined}
									>
										<div className="flex items-start justify-between gap-1">
											{dayPoints !== 0 ? (
												<Badge tone={dayPoints > 0 ? "positive" : "danger"} appearance="tinted" className="min-w-0 truncate px-1 text-[11px] tabular-nums">
													{dayPoints > 0 ? "+" : ""}
													{formatPoints(dayPoints)}
													{/* Spelled out where there's room, so a points badge never reads as "+1 more". */}
													<span className="hidden font-normal sm:inline"> pts</span>
												</Badge>
											) : (
												<span />
											)}
											<Button asChild variant={isToday ? "default" : "ghost"} size="icon-xs">
												<Link
													href={dayViewHref(iso)}
													aria-label={`Open ${dayLabel(iso)}`}
													className="size-7 shrink-0 rounded-full p-0 text-xs tabular-nums"
												>
													{Number(iso.slice(8, 10))}
												</Link>
											</Button>
										</div>
										{/* Reserves the vertical space the absolutely-positioned bars occupy: lanes of
										    1.0625rem plus the 0.125rem gaps between them (3 lanes, 5 from sm). */}
										<div aria-hidden className="h-[3.4375rem] sm:h-[5.8125rem]" />
										{overflow > 0 ? (
											<DayMore iso={iso} overflow={overflow} overflowWide={overflowWide} items={items.filter((item) => item.date <= iso && iso <= item.endDate)} todayIso={todayIso} />
										) : null}
									</div>
								);
							})}
						</div>

						{/* Bar layer. A bar spans real grid columns, so a multi-day event is one element
						    crossing several cells rather than a chip repeated per day. */}
						{/* Not aria-hidden: the event titles live here now, so hiding this layer would
						    hide every event from assistive tech. */}
						<div className="pointer-events-none absolute inset-x-0 top-8 grid grid-cols-7 gap-y-0.5 px-1 sm:top-9 sm:px-1.5">
							{weekBars.map((bar) => {
								const item = byId.get(bar.item.id);
								return item ? <EventBar key={`${bar.item.id}-${bar.weekIndex}`} item={item} bar={bar} wideOnly={bar.lane >= MAX_LANES} /> : null;
							})}
						</div>
					</div>
				);
			})}

		</Card>
		<MonthAgenda items={items} year={year} month={month} todayIso={todayIso} />
		</div>
	);
}

/** One laid-out bar in a week row: shared by the month grid and the Week/Day all-day strip. */
export function EventBar({
	item,
	bar,
	wideOnly = false,
}: {
	item: CalendarItem;
	/** Lanes past the phone cap: hidden below sm, where "+N more" counts them instead. */
	wideOnly?: boolean;
	bar: Pick<LaidOutBar<CalendarBarInput>, "startCol" | "endCol" | "lane" | "continuesLeft" | "continuesRight">;
}) {
	const colour = colourClasses(item.colour);
	const body = (
		<div
			className={cn(
				"flex h-[1.0625rem] items-center gap-1 overflow-hidden px-1 text-[11px] leading-tight sm:text-xs",
				colour.chip,
				// Square off the clipped end so a continued bar reads as continuing.
				bar.continuesLeft ? "rounded-l-none" : "rounded-l",
				bar.continuesRight ? "rounded-r-none" : "rounded-r",
			)}
		>
			{bar.continuesLeft ? <span className="shrink-0 text-muted-foreground">‹</span> : null}
			{/* The dot marks where an event STARTS, so any bar carrying its real start gets
			    one whatever its span. Continuation segments show the chevron instead. */}
			{bar.continuesLeft ? null : <span className={cn("size-1.5 shrink-0 rounded-full", colour.dot)} />}
			<span className="min-w-0 flex-1 truncate">{item.title}</span>
			{bar.continuesRight ? <span className="shrink-0 text-muted-foreground">›</span> : null}
		</div>
	);
	return (
		<div
			className={cn("pointer-events-auto min-w-0", wideOnly && "hidden sm:block")}
			style={{ gridColumn: `${bar.startCol} / ${bar.endCol + 1}`, gridRow: bar.lane + 1 }}
		>
			{item.href ? (
				<Link href={item.href} className="block rounded transition-[opacity,transform] hover:opacity-80 active:scale-[0.98]">
					{body}
				</Link>
			) : (
				body
			)}
		</div>
	);
}

/**
 * Phones only: the grid's bars are too narrow to read there, so the month's items repeat below it as rows
 * a thumb can hit. Days already over stay listed but quieter, so the month still reads whole.
 */
function MonthAgenda({ items, year, month, todayIso }: { items: CalendarItem[]; year: number; month: number; todayIso: string }) {
	const first = isoFor(year, month, 1);
	const last = isoFor(year, month, new Date(Date.UTC(year, month, 0)).getUTCDate());
	const rows = items
		.filter((item) => item.endDate >= first && item.date <= last)
		.sort((a, b) => `${a.date}${a.startsAt ?? ""}`.localeCompare(`${b.date}${b.startsAt ?? ""}`));
	return (
		<section aria-labelledby="month-agenda" className="grid gap-2 sm:hidden">
			<h2 id="month-agenda" className="font-sans text-sm font-semibold text-code-muted">
				{`${MONTHS[month - 1]} at a glance`}
			</h2>
			{rows.length ? (
				<AgendaList items={rows} todayIso={todayIso} />
			) : (
				<EmptyState className="min-h-32 rounded-xl border border-code-line/30 bg-code-surface px-4 py-5">
					<EmptyStateIcon><CalendarDays /></EmptyStateIcon>
					<EmptyStateTitle>No events this month</EmptyStateTitle>
					<EmptyStateDescription>There is nothing on the calendar in {MONTHS[month - 1]}.</EmptyStateDescription>
				</EmptyState>
			)}
		</section>
	);
}

/**
 * "+N more" opens every item on that day in a native popover: no client JS, and the browser handles
 * outside-click and Esc dismissal. It sits in the top layer, so the grid's overflow-hidden can't clip it.
 */
function DayMore({ iso, overflow, overflowWide, items, todayIso }: { iso: string; overflow: number; overflowWide: number; items: CalendarItem[]; todayIso: string }) {
	const id = `day-more-${iso}`;
	const sorted = [...items].sort((a, b) => `${a.date}${a.startsAt ?? ""}`.localeCompare(`${b.date}${b.startsAt ?? ""}`));
	return (
		<>
			<Button
				type="button"
				variant="ghost"
				size="xs"
				popoverTarget={id}
				className={cn(
					"h-7 px-1 text-[11px] text-code-muted underline-offset-2 hover:text-code-ink hover:underline",
					overflowWide === 0 && "sm:hidden",
				)}
			>
				<span className="sm:hidden">+{overflow} more</span>
				<span className="hidden sm:inline">+{overflowWide} more</span>
			</Button>
			<Card
				id={id}
				popover="auto"
				role="dialog"
				aria-labelledby={`${id}-title`}
				aria-describedby={`${id}-description`}
				// open: only. A display class without it would override the browser's hidden state for a closed popover.
				className="m-auto max-h-[min(36rem,calc(100dvh-4rem))] w-[min(26rem,calc(100vw-2rem))] overflow-hidden rounded-2xl border border-code-line/35 p-0 text-code-ink shadow-2xl backdrop:bg-code-hero/30 open:flex open:flex-col"
			>
				<CardHeader className="flex-row items-center gap-3 border-b border-code-line/25 bg-code-quiet/30 p-3 pb-3 sm:px-4">
					<span
						className={cn(
							"grid size-11 shrink-0 place-items-center rounded-full font-sans text-xl tabular-nums",
							iso === todayIso ? "bg-code-accent text-code-accent-foreground" : "bg-code-surface text-code-ink ring-1 ring-code-line/35",
						)}
					>
						{Number(iso.slice(8, 10))}
					</span>
					<div className="grid min-w-0 flex-1 leading-tight">
						<CardTitle id={`${id}-title`} className="truncate">{iso === todayIso ? "Today" : formatDay(iso, { weekday: "long" })}</CardTitle>
						<CardDescription id={`${id}-description`} className="truncate">
							{formatDay(iso, { month: "long", day: "numeric" })} · {items.length} {items.length === 1 ? "item" : "items"}
						</CardDescription>
					</div>
					<Button asChild type="button" variant="ghost" size="sm">
						<Link href={dayViewHref(iso)}>Day view</Link>
					</Button>
					<Button
						type="button"
						variant="ghost"
						size="icon-xs"
						popoverTarget={id}
						popoverTargetAction="hide"
						aria-label="Close"
					>
						<X aria-hidden="true" />
					</Button>
				</CardHeader>
				<CardContent className="min-h-0 flex-1 overflow-y-auto overscroll-contain p-2">
					<ul className="grid content-start gap-1">
						{sorted.map((item) => (
							<li key={item.id}>
								<EventAgendaRow item={item} dateIso={iso} past={item.endDate < todayIso} />
							</li>
						))}
					</ul>
				</CardContent>
			</Card>
		</>
	);
}

export function AgendaList({ items, todayIso, bare = false }: { items: CalendarItem[]; todayIso: string; bare?: boolean }) {
	const list = (
		<ul className="divide-y divide-code-line/20">
			{items.map((item) => (
				<li key={item.id}>
					<EventAgendaRow item={item} past={item.endDate < todayIso} />
				</li>
			))}
		</ul>
	);
	return bare ? list : <Card className="overflow-hidden border border-code-line/30 p-1 shadow-none">{list}</Card>;
}

function formatDay(iso: string, options: Intl.DateTimeFormatOptions): string {
	return new Intl.DateTimeFormat("en", { timeZone: "UTC", ...options }).format(new Date(`${iso}T00:00:00Z`));
}

export function dayLabel(iso: string): string {
	return new Intl.DateTimeFormat("en", { timeZone: "UTC", weekday: "short", month: "short", day: "numeric" }).format(new Date(`${iso}T00:00:00Z`));
}
