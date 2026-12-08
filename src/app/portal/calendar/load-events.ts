import type { getRepositories } from "@/db";
import type { requireActor } from "@/server/auth/actor";
import { toLocalDate } from "@/lib/date-slots";
import type { EventListItem } from "./events-list";

type EventRepository = Awaited<ReturnType<typeof getRepositories>>["events"];
type PublishedEvent = Awaited<ReturnType<EventRepository["listPublished"]>>[number];
type EventMarks = Awaited<ReturnType<Awaited<ReturnType<typeof getRepositories>>["calendar"]["myEventMarks"]>>;

export const PAST_HISTORY_LIMIT = 100;

function toEventListItems(events: PublishedEvent[], marks: EventMarks): EventListItem[] {
	const going = new Set(marks.going);
	const attended = new Set(marks.attended);
	return events.map((event) => ({
		id: event.id,
		title: event.title,
		type: event.type,
		place: event.place,
		startsAt: event.startsAt,
		endsAt: event.endsAt,
		allDay: Boolean(event.allDay),
		readOnly: Boolean(event.readOnly),
		myRole: event.myRole,
		canModerate: event.canModerate,
		going: going.has(event.id),
		attended: attended.has(event.id),
	}));
}

export async function loadEventListWithHistory(
	repositories: Awaited<ReturnType<typeof getRepositories>>,
	actor: Awaited<ReturnType<typeof requireActor>>,
): Promise<{ events: EventListItem[]; hasOlderHistory: boolean }> {
	const pageSize = 100;
	const pageCache = new Map<number, Awaited<ReturnType<typeof repositories.events.listPublished>>>();
	const loadPage = async (offset: number) => {
		const cached = pageCache.get(offset);
		if (cached) return cached;
		const page = await repositories.events.listPublished(actor, { limit: pageSize, offset });
		pageCache.set(offset, page);
		return page;
	};
	// The viewer's RSVPs and check-ins feed the Going and Attended filters. A failed read only empties those.
	const marksRead = repositories.calendar.myEventMarks(actor).catch(() => ({ going: [], attended: [] }));
	const todayStart = new Date(`${toLocalDate(new Date())}T00:00:00+08:00`);
	const firstPage = await loadPage(0);
	const firstTodayIndex = firstPage.findIndex((event) => event.startsAt >= todayStart);
	let todayOffset = 0;
	if (firstTodayIndex >= 0) {
		todayOffset = firstTodayIndex;
	} else if (firstPage.length < pageSize) {
		todayOffset = firstPage.length;
	} else {
		let knownPast = firstPage.length - 1;
		let probeOffset = pageSize;
		let upperBound: number | null = null;
		while (upperBound === null) {
			const page = await loadPage(probeOffset);
			const todayIndex = page.findIndex((event) => event.startsAt >= todayStart);
			if (todayIndex >= 0) {
				upperBound = probeOffset + todayIndex;
			} else if (page.length < pageSize) {
				upperBound = probeOffset + page.length;
			} else {
				knownPast = probeOffset + page.length - 1;
				probeOffset *= 2;
				continue;
			}

			// Exponential probes bound the history search; this lower-bound step finds today's exact offset.
			while (knownPast + 1 < upperBound) {
				const midpoint = Math.floor((knownPast + upperBound) / 2);
				const [event] = await repositories.events.listPublished(actor, { limit: 1, offset: midpoint });
				if (event && event.startsAt < todayStart) knownPast = midpoint;
				else upperBound = midpoint;
			}
			todayOffset = upperBound;
		}
	}

	const historyStart = Math.max(0, todayOffset - PAST_HISTORY_LIMIT);
	const events: PublishedEvent[] = [];
	if (historyStart < todayOffset) {
		const historyPage = await loadPage(historyStart);
		events.push(...historyPage.slice(0, todayOffset - historyStart));
	}
	for (let offset = todayOffset; ; offset += pageSize) {
		const page = await loadPage(offset);
		events.push(...page);
		if (page.length < pageSize) break;
	}
	const marks = await marksRead;
	return {
		events: toEventListItems(events, marks),
		hasOlderHistory: todayOffset > PAST_HISTORY_LIMIT,
	};
}

/** Full history helper for admin pickers that need every published event. */
export async function loadEventList(
	repositories: Awaited<ReturnType<typeof getRepositories>>,
	actor: Awaited<ReturnType<typeof requireActor>>,
): Promise<EventListItem[]> {
	const pageSize = 100;
	const events: PublishedEvent[] = [];
	const marksRead = repositories.calendar.myEventMarks(actor).catch(() => ({ going: [], attended: [] }));
	for (let offset = 0; ; offset += pageSize) {
		const page = await repositories.events.listPublished(actor, { limit: pageSize, offset });
		events.push(...page);
		if (page.length < pageSize) break;
	}
	return toEventListItems(events, await marksRead);
}
