import { env } from "cloudflare:test";
import { drizzle } from "drizzle-orm/d1";
import { beforeEach, describe, expect, it } from "vitest";
import * as schema from "@/db/schema";
import type { Actor } from "@/server/auth/permissions";
import { createAuditRepository } from "../audit";
import { createSurveyResultsRepository } from "../survey-results";

const db = drizzle(env.DB, { schema });
const surveyResults = createSurveyResultsRepository(db, createAuditRepository(db));
const admin: Actor = { memberId: "mem_admin", roles: ["super"] };
const member: Actor = { memberId: "mem_member", roles: ["member"] };

describe("batched survey response counts", () => {
	beforeEach(async () => {
		for (const table of [
			"survey_answers",
			"survey_responses",
			"survey_assignments",
			"survey_questions",
			"surveys",
			"event_debriefs",
			"event_staff",
			"crs_events",
			"audit_logs",
			"members",
		]) {
			await env.DB.prepare(`DELETE FROM ${table}`).run();
		}
		await db.insert(schema.members).values({ id: "mem_admin", email: "admin@example.com", status: "active" });
		await db.insert(schema.surveys).values([
			{ id: "srv_with_responses", title: "With responses", status: "running", createdBy: "mem_admin" },
			{ id: "srv_without_responses", title: "Without responses", status: "running", createdBy: "mem_admin" },
		]);
		await db.insert(schema.surveyResponses).values([
			{ id: "response_invited_1", surveyId: "srv_with_responses", source: "invited", memberId: null },
			{ id: "response_walk_in", surveyId: "srv_with_responses", source: "walk_in", memberId: null },
			{ id: "response_invited_2", surveyId: "srv_with_responses", source: "invited", memberId: null },
		]);
		await env.DB.prepare(
			"INSERT INTO survey_responses (id, survey_id, source, member_id) VALUES (?, ?, ?, NULL)",
		)
			.bind("response_unsupported", "srv_with_responses", "unsupported")
			.run();
	});

	it("counts only invited and walk_in sources, returns zeroes, and deduplicates ids", async () => {
		const counts = await surveyResults.countResponsesBySurveyIds(admin, [
			"srv_with_responses",
			"srv_with_responses",
			"srv_without_responses",
		]);

		expect(counts).toEqual(
			new Map([
				["srv_with_responses", 3],
				["srv_without_responses", 0],
			]),
		);
		expect(await surveyResults.countResponsesBySurveyIds(admin, [])).toEqual(new Map());
	});

	it("chunks large inputs and preserves authorization", async () => {
		const surveyIds = [
			"srv_with_responses",
			"srv_without_responses",
			...Array.from({ length: 89 }, (_, index) => `srv_missing_${index}`),
		];
		const counts = await surveyResults.countResponsesBySurveyIds(admin, surveyIds);

		expect(counts.size).toBe(91);
		expect(counts.get("srv_with_responses")).toBe(3);
		expect(counts.get("srv_without_responses")).toBe(0);
		expect(counts.get("srv_missing_88")).toBe(0);
		await expect(surveyResults.countResponsesBySurveyIds(member, surveyIds)).rejects.toThrow("Not authorized");
	});
});
