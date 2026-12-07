import { env } from "cloudflare:test";
import type { InferInsertModel } from "drizzle-orm";
import { drizzle } from "drizzle-orm/d1";
import { beforeEach, describe, expect, it } from "vitest";
import * as schema from "@/db/schema";
import { createAuditRepository } from "../audit";
import { CHECKIN_LEAD_MS, createEventsRepository } from "../events";
import type { Actor } from "@/server/auth/permissions";
import { crsAttendance, crsEvents, eventStaff } from "@/db/schema";
import { seedMembers } from "../library-test-fixtures";

const db = drizzle(env.DB, { schema });
const events = createEventsRepository(db, createAuditRepository(db));
const scanner: Actor = { memberId: "scanner", roles: ["member"] };
const moderator: Actor = { memberId: "events-moderator", roles: ["events"] };
const fixedNow = new Date("2026-12-08T12:00:00.000Z");

beforeEach(async () => {
	await env.DB.prepare("DELETE FROM crs_attendance").run();
	await env.DB.prepare("DELETE FROM event_staff").run();
	await env.DB.prepare("DELETE FROM crs_events").run();
	await seedMembers(["owner", "scanner", "events-moderator", "attendee-a", "attendee-b"]);
});

describe("Home event query", () => {
	it("keeps live scanners and the first three approved not-ended events, excluding past, pending, and deleted rows", async () => {
		const hour = 60 * 60 * 1000;
		const eventRows: InferInsertModel<typeof crsEvents>[] = [
			{
				id: "evt_past",
				title: "Past",
				type: "workshop",
				status: "approved",
				place: "Campus",
				startsAt: new Date(fixedNow.getTime() - 2 * hour),
				endsAt: new Date(fixedNow.getTime() - hour),
				description: "Past event",
				createdBy: "owner",
				checkinSecret: "past-secret",
			},
			{
				id: "evt_active_approved",
				title: "Active approved",
				type: "workshop",
				status: "approved",
				place: "Campus",
				startsAt: new Date(fixedNow.getTime() - 10 * 60 * 1000),
				endsAt: new Date(fixedNow.getTime() + 50 * 60 * 1000),
				description: "Active scanner event",
				createdBy: "owner",
				checkinSecret: "active-approved-secret",
			},
			{
				id: "evt_active_pending",
				title: "Active pending",
				type: "workshop",
				status: "pending",
				place: "Campus",
				startsAt: new Date(fixedNow.getTime() - 5 * 60 * 1000),
				endsAt: new Date(fixedNow.getTime() + 55 * 60 * 1000),
				description: "Pending scanner event",
				createdBy: "owner",
				checkinSecret: "active-pending-secret",
			},
			{
				id: "evt_owner_scanner",
				title: "Owner scanner",
				type: "workshop",
				status: "pending",
				place: "Campus",
				startsAt: new Date(fixedNow.getTime() - 3 * 60 * 1000),
				endsAt: new Date(fixedNow.getTime() + 57 * 60 * 1000),
				description: "Owner role takes precedence over scanner",
				createdBy: "scanner",
				checkinSecret: "owner-scanner-secret",
			},
			{
				id: "evt_upcoming_a",
				title: "Upcoming A",
				type: "workshop",
				status: "approved",
				place: "Campus",
				startsAt: new Date(fixedNow.getTime() + hour),
				endsAt: null,
				description: "Upcoming event with no end time",
				createdBy: "owner",
				checkinSecret: "upcoming-a-secret",
			},
			{
				id: "evt_upcoming_b",
				title: "Upcoming B",
				type: "workshop",
				status: "approved",
				place: "Campus",
				startsAt: new Date(fixedNow.getTime() + hour),
				endsAt: new Date(fixedNow.getTime() + 2 * hour),
				description: "Upcoming event B",
				createdBy: "owner",
				checkinSecret: "upcoming-b-secret",
			},
			{
				id: "evt_upcoming_c",
				title: "Upcoming C",
				type: "workshop",
				status: "approved",
				place: "Campus",
				startsAt: new Date(fixedNow.getTime() + 2 * hour),
				endsAt: new Date(fixedNow.getTime() + 3 * hour),
				description: "Upcoming event C",
				createdBy: "owner",
				checkinSecret: "upcoming-c-secret",
			},
			{
				id: "evt_upcoming_d",
				title: "Upcoming D",
				type: "workshop",
				status: "approved",
				place: "Campus",
				startsAt: new Date(fixedNow.getTime() + 3 * hour),
				endsAt: new Date(fixedNow.getTime() + 4 * hour),
				description: "Upcoming event D",
				createdBy: "owner",
				checkinSecret: "upcoming-d-secret",
			},
			{
				id: "evt_pending_upcoming",
				title: "Pending upcoming",
				type: "workshop",
				status: "pending",
				place: "Campus",
				startsAt: new Date(fixedNow.getTime() + hour),
				endsAt: new Date(fixedNow.getTime() + 2 * hour),
				description: "Pending event outside scanner window",
				createdBy: "owner",
				checkinSecret: "pending-upcoming-secret",
			},
			{
				id: "evt_deleted_active",
				title: "Deleted active",
				type: "workshop",
				status: "approved",
				place: "Campus",
				startsAt: new Date(fixedNow.getTime() - 60 * 1000),
				endsAt: new Date(fixedNow.getTime() + 59 * 60 * 1000),
				description: "Deleted active event",
				createdBy: "owner",
				checkinSecret: "deleted-active-secret",
				deletedAt: fixedNow,
			},
		];
		for (let offset = 0; offset < eventRows.length; offset += 3) {
			await db.insert(crsEvents).values(eventRows.slice(offset, offset + 3));
		}

		await db.insert(eventStaff).values([
			{ eventId: "evt_past", memberId: "scanner", role: "scanner" },
			{ eventId: "evt_active_approved", memberId: "scanner", role: "scanner" },
			{ eventId: "evt_active_pending", memberId: "scanner", role: "scanner" },
			{ eventId: "evt_owner_scanner", memberId: "scanner", role: "scanner" },
			{ eventId: "evt_pending_upcoming", memberId: "scanner", role: "scanner" },
			{ eventId: "evt_deleted_active", memberId: "scanner", role: "scanner" },
		]);
		await db.insert(crsAttendance).values([
			{ eventId: "evt_active_approved", memberId: "attendee-a", scannedAt: fixedNow, scannedBy: "scanner" },
			{ eventId: "evt_active_approved", memberId: "attendee-b", scannedAt: fixedNow, scannedBy: "scanner" },
			{ eventId: "evt_active_pending", memberId: "attendee-a", scannedAt: fixedNow, scannedBy: "scanner" },
		]);

		const homeEvents = await events.listHomeEvents(scanner, fixedNow);
		expect(homeEvents.map((event) => event.id)).toEqual([
			"evt_active_approved",
			"evt_upcoming_a",
			"evt_upcoming_b",
		]);
		expect(homeEvents.map(({ id, myRole, scannedCount }) => ({ id, myRole, scannedCount }))).toEqual([
			{ id: "evt_active_approved", myRole: "scanner", scannedCount: 2 },
			{ id: "evt_upcoming_a", myRole: null, scannedCount: 0 },
			{ id: "evt_upcoming_b", myRole: null, scannedCount: 0 },
		]);

		const liveScannerIds = homeEvents
			.filter((event) => event.myRole === "scanner" && event.endsAt !== null && fixedNow.getTime() >= event.startsAt.getTime() - CHECKIN_LEAD_MS && fixedNow <= event.endsAt)
			.map((event) => event.id);
		const upcomingIds = homeEvents
			.filter((event) => event.status === "approved" && (event.endsAt ?? event.startsAt) >= fixedNow)
			.slice(0, 3)
			.map((event) => event.id);
		expect(liveScannerIds).toEqual(["evt_active_approved"]);
		expect(upcomingIds).toEqual(["evt_active_approved", "evt_upcoming_a", "evt_upcoming_b"]);

		const moderatorEvents = await events.listHomeEvents(moderator, fixedNow);
		expect(moderatorEvents.map((event) => event.id)).toEqual(upcomingIds);
		expect(moderatorEvents.every((event) => event.myRole === "admin")).toBe(true);
	});
});
