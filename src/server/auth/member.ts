import { cache } from "react";
import { getRepositories } from "@/db";
import type { Actor } from "./permissions";

/** Memoize the same authorized self lookup for every server component in one render. */
export const getMemberForActor = cache(async (actor: Actor) => {
	const repositories = await getRepositories();
	return repositories.members.getById(actor, actor.memberId);
});
