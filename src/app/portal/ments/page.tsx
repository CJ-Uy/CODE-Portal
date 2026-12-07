import Link from "next/link";
import { Settings2 } from "lucide-react";
import { notFound } from "next/navigation";
import { getRepositories } from "@/db";
import { Button } from "@/components/codeponents/button";
import { requireActor } from "@/server/auth/actor";
import { can } from "@/server/auth/permissions";
import { isFeatureEnabled } from "@/server/features";
import { MentsTree } from "./ments-tree";
import { findMentsPerson } from "@/lib/ments";

export const dynamic = "force-dynamic";

export default async function MentsPage({ searchParams }: { searchParams: Promise<{ person?: string }> }) {
	if (!isFeatureEnabled("ments")) notFound();
	const actor = await requireActor();
	const repositories = await getRepositories();
	const [people, member] = await Promise.all([repositories.ments.list(actor), repositories.members.getById(actor, actor.memberId)]);
	const myPerson = member ? findMentsPerson(people, member) : undefined;
	const params = await searchParams;
	return (
		<div className="grid min-w-0 gap-6">
			<header className="flex flex-wrap items-start justify-between gap-3">
				<div><h1 className="font-serif text-code-page font-normal leading-tight tracking-normal text-code-ink text-balance">Ments Tree</h1><p className="mt-1 max-w-2xl text-code-body leading-6 text-code-muted">One community, generations of connections. Find yourself, then follow your Ments line.</p></div>
				{can(actor, "member:manage") ? <Button asChild variant="outline" size="sm"><Link href="/portal/admin/members/ments"><Settings2 className="size-4" /> Manage tree</Link></Button> : null}
			</header>
			<MentsTree people={people} memberId={actor.memberId} myPersonId={myPerson?.id} initialId={typeof params.person === "string" ? params.person : undefined} />
		</div>
	);
}
