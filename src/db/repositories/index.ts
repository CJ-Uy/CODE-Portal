import { createAnnouncementsRepository, createUnavailableAnnouncementsRepository } from "./announcements";
import { createAuditRepository, createUnavailableAuditRepository } from "./audit";
import { createCalendarRepository, type CalendarRepository } from "./calendar";
import { createEmailRepositories, createUnavailableEmailRepositories } from "./email";
import { createEventDebriefsRepository, createUnavailableEventDebriefsRepository } from "./event-debriefs";
import { createEventForumRepository } from "./event-forum";
import { createEventMediaRepository } from "./event-media";
import { createEventsRepository } from "./events";
import { createEventTypeRulesRepository } from "./eventTypeRules";
import { createGalleryRepository, createUnavailableGalleryRepository } from "./gallery";
import { createLibraryRepository, createUnavailableLibraryRepository } from "./library";
import { createLibraryActivityRepository, createUnavailableLibraryActivityRepository } from "./library-activity";
import { createLibraryListsRepository, createUnavailableLibraryListsRepository } from "./library-lists";
import { createLibraryTagsRepository, createUnavailableLibraryTagsRepository } from "./library-tags";
import { createLinksRepository, createUnavailableLinksRepository, type LinkDb } from "./links";
import { createMembersRepository } from "./members";
import { createMentsRepository } from "./ments";
import { createSharedMentsRepository } from "./ments-shared";
import { createImportantLinksRepository, createUnavailableImportantLinksRepository } from "./important-links";
import { createNotificationsRepository, type NotificationsRepository } from "./notifications";
import { createOverviewRepository, type OverviewRepository } from "./overview";
import { createPointTypesRepository } from "./pointTypes";
import { createQuickLinksRepository } from "./quickLinks";
import { createNavPinsRepository } from "./navPins";
import { createRetentionRepository } from "./retention";
import { createUnavailableRetentionRepository } from "./retention-unavailable";
import { createRolesRepository } from "./roles";
import { createRosterRepository } from "./roster";
import { createSessionsRepository } from "./sessions";
import { createSubmissionsRepository, createUnavailableSubmissionsRepository } from "./submissions";
import { createSurveyResultsRepository, createUnavailableSurveyResultsRepository } from "./survey-results";
import { createSurveysRepository, createUnavailableSurveysRepository } from "./surveys";
import type { DrizzleD1Database } from "drizzle-orm/d1";
import type { MemberDb } from "./members";
import type { AuditDb } from "./audit";
import type { getDb } from "../client";
import type * as schema from "../schema";
import type { DatabaseAdapter } from "../types";

type DrizzleDb = ReturnType<typeof getDb>;

/**
 * The library repositories commit related writes with `db.batch`, which D1 has and better-sqlite3 (local dev) does not.
 * This gives the local handle one: the statements run in a single transaction, through the synchronous `.run()` each
 * builder exposes (the same approach as `runAtomic` in events.ts). D1 already has `batch` and is returned as it is.
 */
function withLocalBatch(db: DrizzleD1Database<typeof schema>): DrizzleD1Database<typeof schema> {
	if ("batch" in db) return db;
	const local = db as unknown as { transaction: (run: () => unknown) => unknown };
	return new Proxy(db, {
		get(target, prop) {
			if (prop !== "batch") return Reflect.get(target, prop);
			return async (queries: { run: () => unknown }[]) => local.transaction(() => queries.map((query) => query.run()));
		},
	});
}

export function createDrizzleRepositories(db: DrizzleDb) {
	// getDb() is typed as the union of the sync better-sqlite3 and async D1
	// Drizzle clients. The notifications/overview/audit repos type their handle as
	// the async D1 client (what production and the tests run on); narrow once here,
	// mirroring the existing members cast. The local handle stays compatible at
	// runtime.
	const d1 = db as unknown as DrizzleD1Database<typeof schema>;
	const libraryDb = withLocalBatch(d1);
	const audit = createAuditRepository(d1);
	const retention = createRetentionRepository(db, audit);
	return {
		members: createMembersRepository(db as unknown as MemberDb & AuditDb, audit),
		ments: createMentsRepository(d1, audit),
		sessions: createSessionsRepository(),
		links: createLinksRepository(db as unknown as LinkDb, audit),
		events: createEventsRepository(db, audit),
		eventMedia: createEventMediaRepository(db, audit),
		eventForum: createEventForumRepository(db, audit),
		eventTypeRules: createEventTypeRulesRepository(db, audit),
		pointTypes: createPointTypesRepository(db, audit),
		retention,
		importantLinks: createImportantLinksRepository(d1, audit),
		navPins: createNavPinsRepository(d1, audit),
		quickLinks: createQuickLinksRepository(db, audit),
		roster: createRosterRepository(db, audit),
		roles: createRolesRepository(d1),
		surveys: createSurveysRepository(d1, audit),
		surveyResults: createSurveyResultsRepository(d1, audit),
		eventDebriefs: createEventDebriefsRepository(d1, audit),
		notifications: createNotificationsRepository(d1),
		overview: createOverviewRepository(d1),
		calendar: createCalendarRepository(d1),
		announcements: createAnnouncementsRepository(d1, audit),
		library: createLibraryRepository(libraryDb, audit),
		gallery: createGalleryRepository(libraryDb),
		libraryTags: createLibraryTagsRepository(libraryDb, audit),
		libraryLists: createLibraryListsRepository(libraryDb, audit),
		libraryActivity: createLibraryActivityRepository(libraryDb),
		submissions: createSubmissionsRepository(d1),
		email: createEmailRepositories(d1, audit),
		audit,
	};
}

export type Repositories = ReturnType<typeof createDrizzleRepositories>;

function createUnavailableNotificationsRepository(): NotificationsRepository {
	const unavailable = () => {
		throw new Error("Notifications are unavailable through this repository adapter.");
	};
	return {
		listFeed: unavailable,
		unreadCount: unavailable,
		markRead: unavailable,
		markAllRead: unavailable,
	};
}

function createUnavailableOverviewRepository(): OverviewRepository {
	return {
		getSummary() {
			throw new Error("Overview is unavailable through this repository adapter.");
		},
		getMemberFocus() {
			throw new Error("Overview is unavailable through this repository adapter.");
		},
	};
}

// ponytail: shared-mode parity for calendar reads lands with adapter wiring, not here.
function createUnavailableCalendarRepository(): CalendarRepository {
	const unavailable = () => {
		throw new Error("Calendar is unavailable through this repository adapter.");
	};
	return { getMonth: unavailable, getEvent: unavailable, myEventMarks: unavailable };
}

export function createSharedRepositories(adapter: DatabaseAdapter): Repositories {
	const audit = createUnavailableAuditRepository();
	const unavailable = () => {
		throw new Error("This operation is only available through the shared /internal API.");
	};
	return {
		ments: createSharedMentsRepository(),
		members: {
			list: async (_actor, input) => adapter.listMembers().then((members) => members.slice(0, input?.limit ?? 25)),
			listPage: async (_actor, input) => {
				if (!adapter.listMembersPage) throw new Error("Member pages are unavailable through this repository adapter.");
				return adapter.listMembersPage(input ?? {});
			},
			search: async () => {
				// Admin-critical read: fail loud in shared-dev rather than returning [] (spec §5).
				throw new Error("Member search is only available through the shared /internal API.");
			},
			getById: async (_actor, id) => adapter.getMemberById(id),
			create: async (_actor, input) => adapter.createMember(input),
			updateProfile: async (_actor, id, input) => adapter.updateMemberProfile(id, input),
			delete: async () => {
				throw new Error("Member deletion is unavailable through this repository adapter.");
			},
		},
		sessions: createSessionsRepository(),
		links: createUnavailableLinksRepository(),
		events: new Proxy({}, { get: () => unavailable }) as ReturnType<typeof createEventsRepository>,
		eventMedia: new Proxy({}, { get: () => unavailable }) as ReturnType<typeof createEventMediaRepository>,
		eventForum: new Proxy({}, { get: () => unavailable }) as ReturnType<typeof createEventForumRepository>,
		eventTypeRules: new Proxy({}, { get: () => unavailable }) as ReturnType<typeof createEventTypeRulesRepository>,
		pointTypes: new Proxy({}, { get: () => unavailable }) as ReturnType<typeof createPointTypesRepository>,
		retention: createUnavailableRetentionRepository(),
		importantLinks: createUnavailableImportantLinksRepository(),
		navPins: new Proxy({}, { get: () => unavailable }) as ReturnType<typeof createNavPinsRepository>,
		quickLinks: new Proxy({}, { get: () => unavailable }) as ReturnType<typeof createQuickLinksRepository>,
		roster: new Proxy({}, { get: () => unavailable }) as ReturnType<typeof createRosterRepository>,
		roles: new Proxy({}, { get: () => unavailable }) as ReturnType<typeof createRolesRepository>,
		surveys: createUnavailableSurveysRepository(),
		surveyResults: createUnavailableSurveyResultsRepository(),
		eventDebriefs: createUnavailableEventDebriefsRepository(),
		notifications: createUnavailableNotificationsRepository(),
		overview: createUnavailableOverviewRepository(),
		calendar: createUnavailableCalendarRepository(),
		announcements: createUnavailableAnnouncementsRepository(),
		library: createUnavailableLibraryRepository(),
		gallery: createUnavailableGalleryRepository(),
		libraryTags: createUnavailableLibraryTagsRepository(),
		libraryLists: createUnavailableLibraryListsRepository(),
		libraryActivity: createUnavailableLibraryActivityRepository(),
		submissions: createUnavailableSubmissionsRepository(),
		email: createUnavailableEmailRepositories(),
		audit,
	};
}
