"use server";

import { revalidatePath } from "next/cache";
import { z } from "zod";
import { getRepositories } from "@/db";
import { parseEmailColumn } from "@/lib/roster-emails";
import { requireActor } from "@/server/auth/actor";

const inviteSchema = z.object({
	email: z.string().trim().toLowerCase().email(),
});

export async function inviteMemberAction(formData: FormData) {
	const actor = await requireActor();
	const input = inviteSchema.parse({ email: formData.get("email") });
	const repositories = await getRepositories();
	await repositories.members.create(actor, { email: input.email, name: null });
	revalidatePath("/portal/admin/members/list");
	revalidatePath("/portal/admin/members/roles");
}

export type BulkAddResult = { processed: number; dedupedInput: number; invalid: string[] };

const MEMBER_CREATE_BATCH_SIZE = 20;

export async function bulkAddMembersAction(input: { raw: string }): Promise<BulkAddResult> {
	const actor = await requireActor();
	const raw = z.string().max(64 * 1024, "Too much text pasted — split into smaller batches.").parse(input.raw);
	const { valid, invalid, dedupedInput } = parseEmailColumn(raw);
	if (valid.length > 500) {
		throw new Error("Too many emails (max 500 per submission). Split into smaller batches.");
	}
	const repositories = await getRepositories();
	let created = 0;
	try {
		for (let offset = 0; offset < valid.length; offset += MEMBER_CREATE_BATCH_SIZE) {
			const batch = valid.slice(offset, offset + MEMBER_CREATE_BATCH_SIZE);
			const settled = await Promise.allSettled(
				batch.map((email) => repositories.members.create(actor, { email, name: null })),
			);
			let firstError: unknown;
			for (const result of settled) {
				if (result.status === "fulfilled") {
					created += 1;
				} else if (firstError === undefined) {
					firstError = result.reason;
				}
			}
			if (firstError !== undefined) {
				const baseMessage = firstError instanceof Error ? firstError.message : "Failed to add some members.";
				throw new Error(
					created > 0
						? `Added ${created} of ${valid.length} members before an error occurred: ${baseMessage}`
						: baseMessage,
				);
			}
		}
	} finally {
		if (created > 0 || valid.length === 0) {
			revalidatePath("/portal/admin/members/list");
			revalidatePath("/portal/admin/members/roles");
		}
	}
	return { processed: valid.length, dedupedInput, invalid };
}

export async function deleteMemberAction(formData: FormData) {
	const actor = await requireActor();
	const id = z.string().min(1).parse(formData.get("id"));
	const repositories = await getRepositories();
	await repositories.members.delete(actor, id);
	revalidatePath("/portal/admin/members/list");
	revalidatePath("/portal/admin/members/roles");
}
