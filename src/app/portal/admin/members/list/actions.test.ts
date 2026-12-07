import { beforeEach, describe, expect, it, vi } from "vitest";
import type { Actor } from "@/server/auth/permissions";

const mocks = vi.hoisted(() => ({
	getRepositories: vi.fn(),
	requireActor: vi.fn(),
	revalidatePath: vi.fn(),
}));

vi.mock("next/cache", () => ({ revalidatePath: mocks.revalidatePath }));
vi.mock("@/db", () => ({ getRepositories: mocks.getRepositories }));
vi.mock("@/server/auth/actor", () => ({ requireActor: mocks.requireActor }));

import { bulkAddMembersAction } from "./actions";

const actor: Actor = { memberId: "admin", roles: ["member_admin"] };
const createMember = vi.fn(async (memberActor: Actor, input: { email: string; name: null }) => {
	void memberActor;
	void input;
	return null;
});

beforeEach(() => {
	vi.clearAllMocks();
	mocks.requireActor.mockResolvedValue(actor);
	mocks.getRepositories.mockResolvedValue({ members: { create: createMember } });
});

describe("bulk member add", () => {
	it("keeps the response and email order while limiting concurrent creates", async () => {
		let activeCreates = 0;
		let maxConcurrentCreates = 0;
		createMember.mockImplementation(async () => {
			activeCreates += 1;
			maxConcurrentCreates = Math.max(maxConcurrentCreates, activeCreates);
			await Promise.resolve();
			activeCreates -= 1;
			return null;
		});

		const emails = Array.from({ length: 41 }, (_, index) => `member-${index}@example.com`);
		const result = await bulkAddMembersAction({ raw: [...emails, emails[0], "not-an-email"].join("\n") });

		expect(result).toEqual({ processed: 41, dedupedInput: 1, invalid: ["not-an-email"] });
		expect(createMember.mock.calls.map(([, input]) => input.email)).toEqual(emails);
		expect(maxConcurrentCreates).toBe(20);
		expect(mocks.revalidatePath).toHaveBeenCalledTimes(2);
	});
});
