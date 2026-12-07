import { env } from "cloudflare:test";
import { drizzle } from "drizzle-orm/d1";
import { beforeEach, describe, expect, it } from "vitest";
import * as schema from "@/db/schema";
import { createAuditRepository } from "../audit";
import { createEventsRepository } from "../events";
import { actors, resetLibrary, seedMembers } from "../library-test-fixtures";
import { createLibraryActivityRepository } from "../library-activity";

const db = drizzle(env.DB, { schema });
const activity = createLibraryActivityRepository(db);
const events = createEventsRepository(db, createAuditRepository(db));
const fixedNow = new Date("2026-12-08T12:00:00.000Z");

beforeEach(async () => {
	await env.DB.prepare("DELETE FROM crs_attendance").run();
	await env.DB.prepare("DELETE FROM event_staff").run();
	await env.DB.prepare("DELETE FROM crs_events").run();
	await resetLibrary();
	await seedMembers(["owner", "other", "third", "fourth", "fifth", "sixth", "scanner"]);
});

describe("batched owner weekly activity", () => {
	it("returns identical weeks, zeroes empty input, and rejects missing or non-owned items", async () => {
		await db.insert(schema.libraryItems).values([
			{ id: "lib_owner_open", title: "Open", createdBy: "owner" },
			{ id: "lib_owner_quiet", title: "Quiet", createdBy: "owner", status: "pending_review" },
			{ id: "lib_other", title: "Other", createdBy: "other" },
		]);
		await db.insert(schema.libraryItemMemberDays).values([
			{ itemId: "lib_owner_open", memberId: "other", day: "2026-12-02", opens: 3, activeSeconds: 125 },
			{ itemId: "lib_owner_open", memberId: "third", day: "2026-11-21", opens: 2, activeSeconds: 80 },
		]);

		const expected = new Map([
			["lib_owner_open", await activity.weeklyForOwner(actors.owner, "lib_owner_open", fixedNow)],
			["lib_owner_quiet", await activity.weeklyForOwner(actors.owner, "lib_owner_quiet", fixedNow)],
		]);
		expect(await activity.weeklyForOwnerBatch(actors.owner, ["lib_owner_open", "lib_owner_quiet"], fixedNow)).toEqual(expected);
		expect(await activity.weeklyForOwnerBatch(actors.owner, [], fixedNow)).toEqual(new Map());
		await expect(activity.weeklyForOwnerBatch(actors.owner, ["lib_other"], fixedNow)).rejects.toThrow("Library item not found.");
		await expect(activity.weeklyForOwnerBatch(actors.owner, ["lib_missing"], fixedNow)).rejects.toThrow("Library item not found.");
	});

	it("chunks 95 requested items and keeps zero rows for quiet items", async () => {
		const ids = Array.from({ length: 95 }, (_, index) => `lib_many_${String(index).padStart(3, "0")}`);
		for (let offset = 0; offset < ids.length; offset += 30) {
			const chunk = ids.slice(offset, offset + 30);
			const values = chunk.flatMap((id) => [id, id, "owner"]);
			const rows = chunk.map(() => "(?, ?, ?, 'published')").join(", ");
			await env.DB.prepare(`INSERT INTO library_items (id, title, created_by, status) VALUES ${rows}`).bind(...values).run();
		}
		await db.insert(schema.libraryItemMemberDays).values({
			itemId: ids[94],
			memberId: "other",
			day: "2026-12-02",
			opens: 4,
			activeSeconds: 240,
		});

		const result = await activity.weeklyForOwnerBatch(actors.owner, ids, fixedNow);
		expect(result.size).toBe(95);
		expect(result.get(ids[0])).toHaveLength(12);
		expect(result.get(ids[0])?.every((week) => week.opens === 0 && week.activeSeconds === 0)).toBe(true);
		expect(result.get(ids[94])).toEqual(await activity.weeklyForOwner(actors.owner, ids[94], fixedNow));
	});
});

describe("event attendance page narrowing", () => {
	it("returns the same ordered page and counts for 50 future events with 300 attendance rows", async () => {
		const now = Date.now();
		const eventIds = Array.from({ length: 50 }, (_, index) => `evt_page_${String(index).padStart(2, "0")}`);
		for (let offset = 0; offset < eventIds.length; offset += 10) {
			const chunk = eventIds.slice(offset, offset + 10);
			const values = chunk.flatMap((id, chunkIndex) => [id, `Upcoming ${String(offset + chunkIndex).padStart(2, "0")}`, now + (offset + chunkIndex + 1) * 86_400_000]);
			const rows = chunk.map(() => "(?, ?, 'workshop', 'approved', 'Campus', ?, 'Fixture event', 'owner', 'fixture-secret')").join(", ");
			await env.DB.prepare(
				`INSERT INTO crs_events (id, title, type, status, place, starts_at, description, created_by, checkin_secret) VALUES ${rows}`,
			)
				.bind(...values)
				.run();
		}

		const attendeeIds = ["other", "third", "fourth", "fifth", "sixth", "scanner"];
		for (let offset = 0; offset < eventIds.length; offset += 4) {
			const rows = eventIds.slice(offset, offset + 4).flatMap((eventId) =>
				attendeeIds.map((memberId) => ({ eventId, memberId, scannedAt: new Date(now), scannedBy: "scanner" })),
			);
			await db.insert(schema.crsAttendance).values(rows);
		}

		const firstPage = await events.listPublished(actors.owner, { limit: 3 });
		expect(firstPage.map(({ id, scannedCount, myRole }) => ({ id, scannedCount, myRole }))).toEqual([
			{ id: eventIds[0], scannedCount: 6, myRole: "owner" },
			{ id: eventIds[1], scannedCount: 6, myRole: "owner" },
			{ id: eventIds[2], scannedCount: 6, myRole: "owner" },
		]);
		expect((await events.listPublished(actors.owner, { limit: 3, offset: 3 })).map((row) => row.id)).toEqual(eventIds.slice(3, 6));
	});
});
