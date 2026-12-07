import type { AnnouncementFeedItem } from "@/db/repositories/announcements";
import type { EventRecord } from "@/db/repositories/events";
import type { MemberOverviewFocus } from "@/db/repositories/overview";
import type { LibraryCard } from "@/db/repositories/library";
import type { TermOption } from "@/db/repositories/retention";
import { fromLocalInput, toLocalDate } from "@/lib/date-slots";
import { buildRetentionProgress } from "@/lib/retention-parts";

export type PortalHomeDemo = {
	summary: MemberOverviewFocus;
	events: EventRecord[];
	terms: TermOption[];
	announcements: AnnouncementFeedItem[];
	libraryCards: LibraryCard[];
};

function dayAt(now: Date, offset: number): string {
	const [year, month, day] = toLocalDate(now).split("-").map(Number);
	return new Date(Date.UTC(year, month - 1, day + offset)).toISOString().slice(0, 10);
}

function at(now: Date, dayOffset: number, time: string): Date {
	return fromLocalInput(`${dayAt(now, dayOffset)}T${time}`);
}

function event(now: Date, input: {
	id: string;
	title: string;
	type: string;
	place: string;
	description: string;
	dayOffset: number;
	start: string;
	end: string;
	points: number | null;
	capacity: number;
}): EventRecord {
	return {
		id: input.id,
		title: input.title,
		type: input.type,
		status: "approved",
		points: input.points,
		place: input.place,
		capacity: input.capacity,
		graceMinutes: 15,
		startsAt: at(now, input.dayOffset, input.start),
		endsAt: at(now, input.dayOffset, input.end),
		allDay: false,
		readOnly: false,
		publicCode: null,
		description: input.description,
		rsvpFormJson: [],
		rsvpResponsesPublic: false,
		createdBy: "demo-member",
		approvedBy: "demo-admin",
		approvedAt: new Date(now.getTime() - 2 * 86_400_000),
		checkinSecret: "local-demo-only",
		createdAt: new Date(now.getTime() - 4 * 86_400_000),
		deletedAt: null,
		myRole: null,
		canModerate: false,
		canSetPoints: false,
		scannedCount: 0,
	};
}

export function makePortalHomeDemo(now: Date): PortalHomeDemo {
	const year = Number(toLocalDate(now).slice(0, 4));
	const termName = `AY ${year}-${year + 1}`;
	const yearStartsAt = at(now, -220, "00:00");
	const secondSemesterStartsAt = at(now, -30, "00:00");
	const yearEndsAt = at(now, 150, "23:59");
	const retentionProgress = buildRetentionProgress(
		[
			{ id: "demo-community", label: "Community", retentionPeriod: "year", position: 0 },
			{ id: "demo-project", label: "Project work", retentionPeriod: "semester", position: 1 },
			{ id: "demo-service", label: "Service", retentionPeriod: "semester", position: 2 },
		],
		{ startsAt: yearStartsAt, endsAt: yearEndsAt, secondSemesterStartsAt },
		[
			{ pointTypeId: "demo-community", points: 1, countsOn: at(now, -140, "15:30") },
			{ pointTypeId: "demo-project", points: 1, countsOn: at(now, -160, "15:30") },
			{ pointTypeId: "demo-project", points: 1, countsOn: at(now, -15, "15:30") },
			{ pointTypeId: "demo-service", points: 1, countsOn: at(now, -160, "15:30") },
		],
		[{ pointTypeId: "demo-service", points: 1, countsOn: at(now, -15, "15:30") }],
		now,
	);
	const announcements: AnnouncementFeedItem[] = [
		{
			id: "home-demo-announcement-1",
			tag: "Members",
			title: "Sign-ups are open for the project clinic",
			body: "Bring a draft, a question, or a problem you are working through. Small groups meet Thursday afternoon.",
			pinned: true,
			audience: "All members",
			linkedEventId: null,
			createdBy: "demo-admin",
			createdAt: new Date(now.getTime() - 3 * 60 * 60_000),
			updatedAt: new Date(now.getTime() - 3 * 60 * 60_000),
			unread: true,
		},
		{
			id: "home-demo-announcement-2",
			tag: "Learning",
			title: "The partner interview guide has been updated",
			body: "The revised guide includes a short consent script and a clearer note-taking template.",
			pinned: false,
			audience: "All members",
			linkedEventId: null,
			createdBy: "demo-admin",
			createdAt: new Date(now.getTime() - 2 * 86_400_000),
			updatedAt: new Date(now.getTime() - 2 * 86_400_000),
			unread: true,
		},
		{
			id: "home-demo-announcement-3",
			tag: "Community",
			title: "A note from the learning team",
			body: "This month's open studio is a chance to share work in progress and get feedback from other members.",
			pinned: false,
			audience: "All members",
			linkedEventId: null,
			createdBy: "demo-admin",
			createdAt: new Date(now.getTime() - 5 * 86_400_000),
			updatedAt: new Date(now.getTime() - 5 * 86_400_000),
			unread: false,
		},
	];

	return {
		summary: {
			retention: { termName, progress: retentionProgress },
			pendingSurveys: 1,
			oldestPendingSurveyId: "home-demo-feedback",
		},
		terms: [{ id: "home-demo-term", name: termName, isCurrent: true }],
		events: [
			event(now, {
				id: "home-demo-event-1",
				title: "CODE project clinic",
				type: "workshop",
				place: "Learning Commons, Faber Hall",
				description: "Bring a project draft and get feedback from other members.",
				dayOffset: 1,
				start: "16:30",
				end: "18:00",
				points: 1,
				capacity: 24,
			}),
			event(now, {
				id: "home-demo-event-2",
				title: "CODE Assembly: Midyear updates",
				type: "official",
				place: "Escaler Hall",
				description: "Hear the latest from the committees and meet the new project teams.",
				dayOffset: 4,
				start: "17:00",
				end: "19:00",
				points: 1,
				capacity: 80,
			}),
			event(now, {
				id: "home-demo-event-3",
				title: "Open studio and game night",
				type: "community",
				place: "Faber Hall, Room 204",
				description: "A relaxed evening to share work, play a few rounds, and catch up.",
				dayOffset: 9,
				start: "18:00",
				end: "20:30",
				points: null,
				capacity: 36,
			}),
		],
		announcements,
		libraryCards: [
			{
				id: "home-demo-library-1",
				kind: "guide",
				format: "page",
				source: "code",
				title: "A practical guide to client discovery",
				dek: "A field guide for asking better questions before building a solution.",
				authorsJson: [{ name: "CODE Learning Team" }],
				year: year,
				subtype: null,
				formatDetail: null,
				engagementType: null,
				publicReadiness: null,
				confidentiality: "members",
				status: "published",
				fileType: null,
				fileCode: null,
				tagNames: ["Research", "Projects"],
				saves: 18,
			},
			{
				id: "home-demo-library-2",
				kind: "template",
				format: "page",
				source: "member",
				title: "Project brief for community partners",
				dek: "A one-page starting point for scoping a collaborative project.",
				authorsJson: [{ name: "Mika Santos" }, { name: "Alex Reyes" }],
				year: year,
				subtype: null,
				formatDetail: null,
				engagementType: null,
				publicReadiness: null,
				confidentiality: "members",
				status: "published",
				fileType: null,
				fileCode: null,
				tagNames: ["Template", "Planning"],
				saves: 11,
			},
			{
				id: "home-demo-library-3",
				kind: "code_document",
				format: "file",
				source: "code",
				title: "First-year design sprint notes",
				dek: "A short recap of the methods used in the first-year studio.",
				authorsJson: [{ name: "Learning Committee" }],
				year: year,
				subtype: "Module",
				formatDetail: "PDF",
				engagementType: null,
				publicReadiness: null,
				confidentiality: "members",
				status: "published",
				fileType: "application/pdf",
				fileCode: "CODE-DES-01",
				tagNames: ["Design", "Learning"],
				saves: 9,
			},
		],
	};
}
