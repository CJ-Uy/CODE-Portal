"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { Button } from "@/components/codeponents/button";
import { EventsCalendar, type EventCalendarEvent, type EventCalendarView } from "@/components/codeponents/events-calendar";
import { PageHeader } from "@/components/portal/page-header";
import type { CalendarItem } from "@/lib/calendar";
import { loadCalendarMonthAction } from "./actions";

type MonthData = CalendarItem[];

function monthKey(date: Date) {
	return `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, "0")}`;
}

function localDay(value: string) {
	const [year, month, day] = value.split("-").map(Number);
	return new Date(year, month - 1, day, 12);
}

/** Preserve Manila wall-clock display even when a member's browser uses another time zone. */
function manilaWallTime(value: string) {
	const parts = new Intl.DateTimeFormat("en-CA", {
		timeZone: "Asia/Manila",
		year: "numeric",
		month: "2-digit",
		day: "2-digit",
		hour: "2-digit",
		minute: "2-digit",
		second: "2-digit",
		hourCycle: "h23",
	}).formatToParts(new Date(value));
	const part = (type: Intl.DateTimeFormatPartTypes) => Number(parts.find((item) => item.type === type)?.value);
	return new Date(part("year"), part("month") - 1, part("day"), part("hour"), part("minute"), part("second"));
}

function toneFor(item: CalendarItem): "accent" | "positive" | "warning" | "neutral" {
	if (item.source === "birthday" || item.colour === "emerald") return "positive";
	if (item.source === "term_deadline" || item.colour === "amber" || item.colour === "rose") return "warning";
	if (item.colour === "slate") return "neutral";
	return "accent";
}

function toCalendarEvent(item: CalendarItem): EventCalendarEvent {
	const allDay = item.source !== "event" || Boolean(item.allDay);
	return {
		id: item.id,
		title: item.title,
		start: !allDay && item.startsAt ? manilaWallTime(item.startsAt) : localDay(item.date),
		end: !allDay && item.endsAt ? manilaWallTime(item.endsAt) : undefined,
		allDay,
		category: item.source === "birthday" ? "Birthday" : item.source === "term_deadline" ? "Deadline" : "Event",
		tone: toneFor(item),
	};
}

function monthDate(date: Date) {
	return new Date(date.getFullYear(), date.getMonth(), 1, 12);
}

function monthOffset(date: Date, amount: number) {
	return new Date(date.getFullYear(), date.getMonth() + amount, 1, 12);
}

function parseDate(value: string | null, fallback: Date) {
	if (!value || !/^\d{4}-\d{2}-\d{2}$/.test(value)) return fallback;
	const parsed = localDay(value);
	return Number.isNaN(parsed.getTime()) ? fallback : parsed;
}

export function CalendarWorkspace({
	initialItems,
	initialMonth,
	initialSelectedDate,
	initialView,
}: {
	initialItems: CalendarItem[];
	initialMonth: Date;
	initialSelectedDate: Date;
	initialView: EventCalendarView;
}) {
	const router = useRouter();
	const [items, setItems] = useState(initialItems);
	const [month, setMonth] = useState(monthDate(initialMonth));
	const [selectedDate, setSelectedDate] = useState(initialSelectedDate);
	const [loading, setLoading] = useState(false);
	const cacheRef = useRef(new Map<string, MonthData>([[monthKey(initialMonth), initialItems]]));
	const pendingRef = useRef(new Map<string, Promise<void>>());
	const loadCountRef = useRef(0);
	const requestVersionRef = useRef(0);
	const refreshingRef = useRef(false);
	const stateRef = useRef({ month: monthDate(initialMonth), selectedDate: initialSelectedDate });

	const syncUrl = useCallback((next = stateRef.current) => {
		const url = new URL(window.location.href);
		url.searchParams.set("year", String(next.month.getFullYear()));
		url.searchParams.set("month", String(next.month.getMonth() + 1));
		url.searchParams.set("date", dateKey(next.selectedDate));
		window.history.replaceState(null, "", `${url.pathname}${url.search}${url.hash}`);
	}, []);

	const applyMonthData = useCallback((key: string, data: MonthData) => {
		cacheRef.current.set(key, data);
		const nextItems = new Map<string, CalendarItem>();
		for (const cached of cacheRef.current.values()) {
			for (const item of cached) nextItems.set(item.id, item);
		}
		setItems(Array.from(nextItems.values()));
	}, []);

	const ensureMonth = useCallback(async (date: Date) => {
		const key = monthKey(date);
		if (cacheRef.current.has(key)) return;
		const pending = pendingRef.current.get(key);
		if (pending) return pending;

		const requestVersion = requestVersionRef.current;
		loadCountRef.current += 1;
		setLoading(true);
		const request = loadCalendarMonthAction({ year: date.getFullYear(), month: date.getMonth() + 1 })
			.then((data) => {
				if (requestVersion === requestVersionRef.current) applyMonthData(key, data);
			})
			.catch(() => undefined);
		pendingRef.current.set(key, request);
		void request.finally(() => {
			if (pendingRef.current.get(key) === request) pendingRef.current.delete(key);
			loadCountRef.current -= 1;
			if (loadCountRef.current === 0) setLoading(false);
		});
		return request;
	}, [applyMonthData]);

	const ensureNeighborhood = useCallback((date: Date) => {
		void Promise.all([
			ensureMonth(monthOffset(date, -1)),
			ensureMonth(date),
			ensureMonth(monthOffset(date, 1)),
		]);
	}, [ensureMonth]);

	const refreshNeighborhood = useCallback(async (date: Date) => {
		const dates = [monthOffset(date, -1), monthDate(date), monthOffset(date, 1)];
		const requestVersion = ++requestVersionRef.current;
		refreshingRef.current = true;
		pendingRef.current.clear();
		loadCountRef.current += 1;
		setLoading(true);
		try {
			const data = await Promise.all(dates.map((monthToLoad) =>
				loadCalendarMonthAction({ year: monthToLoad.getFullYear(), month: monthToLoad.getMonth() + 1 }),
			));
			if (
				requestVersion !== requestVersionRef.current ||
				monthKey(stateRef.current.month) !== monthKey(date)
			) return;
			cacheRef.current.clear();
			for (const [index, monthToLoad] of dates.entries()) {
				cacheRef.current.set(monthKey(monthToLoad), data[index]);
			}
			const nextItems = new Map<string, CalendarItem>();
			for (const cached of cacheRef.current.values()) {
				for (const item of cached) nextItems.set(item.id, item);
			}
			setItems(Array.from(nextItems.values()));
		} catch {
			// Keep the current calendar visible if a background refresh cannot reach the server.
		} finally {
			loadCountRef.current -= 1;
			if (requestVersion === requestVersionRef.current) refreshingRef.current = false;
			if (loadCountRef.current === 0) setLoading(false);
		}
	}, []);

	useEffect(() => {
		ensureNeighborhood(month);
	}, [ensureNeighborhood, month]);

	useEffect(() => {
		const onPopState = () => {
			const params = new URLSearchParams(window.location.search);
			const nextDate = parseDate(params.get("date"), stateRef.current.selectedDate);
			const year = Number(params.get("year"));
			const monthNumber = Number(params.get("month"));
			const nextMonth = year >= 2000 && year <= 2100 && monthNumber >= 1 && monthNumber <= 12
				? new Date(year, monthNumber - 1, 1, 12)
				: monthDate(nextDate);
			const nextState = { month: nextMonth, selectedDate: nextDate };
			stateRef.current = nextState;
			setMonth(nextMonth);
			setSelectedDate(nextDate);
			void refreshNeighborhood(nextMonth);
		};
		window.addEventListener("popstate", onPopState);
		return () => window.removeEventListener("popstate", onPopState);
	}, [refreshNeighborhood]);

	const handleMonthChange = (nextMonth: Date) => {
		const normalized = monthDate(nextMonth);
		stateRef.current = { ...stateRef.current, month: normalized };
		setMonth(normalized);
		syncUrl();
		if (refreshingRef.current) void refreshNeighborhood(normalized);
		else ensureNeighborhood(normalized);
	};
	const handleDateChange = (nextDate: Date) => {
		stateRef.current = { ...stateRef.current, selectedDate: nextDate };
		setSelectedDate(nextDate);
		syncUrl();
	};
	const handleCreateEvent = (date: Date) => {
		stateRef.current = { ...stateRef.current, selectedDate: date };
		setSelectedDate(date);
		const url = new URL(window.location.href);
		url.searchParams.set("create", "1");
		url.searchParams.set("date", dateKey(date));
		window.history.replaceState(null, "", `${url.pathname}${url.search}${url.hash}`);
	};

	const events = items.map(toCalendarEvent);

	return (
		<div aria-busy={loading} className="mx-auto grid w-full min-w-0 gap-5">
			<PageHeader
				title="Calendar"
				description="Browse shared CODE events and important dates."
				actions={(
					<Button size="sm" type="button" onClick={() => handleCreateEvent(selectedDate)}>
						Add event
					</Button>
				)}
			/>
			<EventsCalendar
				events={events}
				selectedDate={selectedDate}
				month={month}
				onDateChange={handleDateChange}
				onMonthChange={handleMonthChange}
				defaultView={initialView}
				onEventSelect={(event) => {
					const selectedItem = items.find((item) => item.id === event.id);
					if (selectedItem?.href) router.push(selectedItem.href);
				}}
				locale="en-PH"
				weekStartsOn={0}
			/>
		</div>
	);
}

function dateKey(date: Date) {
	return `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, "0")}-${String(date.getDate()).padStart(2, "0")}`;
}
