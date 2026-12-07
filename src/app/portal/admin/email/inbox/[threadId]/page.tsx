import { notFound } from "next/navigation";
import { getRepositories } from "@/db";
import { requireActor } from "@/server/auth/actor";
import { InboxView } from "../inbox-view";
import { parseInboxParams } from "../params";

export const dynamic = "force-dynamic";

export default async function ThreadPage({
	params,
	searchParams,
}: {
	params: Promise<{ threadId: string }>;
	searchParams: Promise<{ folder?: string | string[]; filter?: string | string[] }>;
}) {
	const [actor, { threadId }, rawSearchParams] = await Promise.all([requireActor(), params, searchParams]);
	const { folder, filter } = parseInboxParams(rawSearchParams);
	const { email } = await getRepositories();
	const [view, threads, assignees] = await Promise.all([
		email.inbox.get(actor, threadId),
		email.inbox.list(actor, { folder, filter }),
		email.inbox.listAssignees(actor),
	]);
	if (!view) notFound();
	return <InboxView folder={folder} filter={filter} threads={threads} view={view} assignees={assignees} />;
}
