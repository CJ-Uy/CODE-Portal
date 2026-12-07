import Link from "next/link";
import { redirect } from "next/navigation";
import { Bookmark, Pencil, Plus } from "lucide-react";
import { Button } from "@/components/codeponents/button";
import { EmptyState, EmptyStateAction, EmptyStateDescription, EmptyStateIcon, EmptyStateTitle } from "@/components/codeponents/empty-state";
import { PageHeader } from "@/components/portal/page-header";
import { getRepositories } from "@/db";
import type { ImportantLink } from "@/db/repositories/important-links";
import { linkHost, linkKindOf } from "@/lib/link-kinds";
import { getActor } from "@/server/auth/actor";
import { can } from "@/server/auth/permissions";
import { signInPath } from "@/server/auth/sign-in";
import { newLinkIds, type DirectorySection } from "./directory";
import { DirectoryView } from "./directory-view";

export const dynamic = "force-dynamic";

const EDITOR_PATH = "/portal/admin/content/important-links";

export default async function ImportantLinksPage() {
	const actor = await getActor();
	if (!actor) redirect(await signInPath());
	const repositories = await getRepositories();
	// Like quick links, important links have no shared-dev internal proxy; show the empty state instead of crashing.
	const directory = await repositories.importantLinks.listDirectory(actor).catch(() => ({ categories: [], uncategorized: [] }));
	const canEdit = can(actor, "nav:configure");

	const groups = directory.categories.filter((category) => category.links.length > 0).map(({ id, name, links }) => ({ id, name, links }));
	if (directory.uncategorized.length > 0) {
		groups.push({ id: "other", name: groups.length > 0 ? "Other links" : "Links", links: directory.uncategorized });
	}
	const fresh = newLinkIds(groups.flatMap((group) => group.links), new Date());
	const toView = (link: ImportantLink) => ({
		id: link.id,
		title: link.title,
		url: link.url,
		description: link.description,
		kind: linkKindOf(link),
		host: linkHost(link.url),
		isNew: fresh.has(link.id),
	});
	const sections: DirectorySection[] = groups.map((group) => ({ id: group.id, name: group.name, links: group.links.map(toView) }));

	return (
		<div className="grid min-w-0 gap-8">
			<PageHeader
				title="Important links"
				description="CODE&apos;s shared sheets, folders and forms, kept current by the admins."
				actions={canEdit && sections.length > 0 ? (
					<Button asChild variant="outline" className="min-h-10">
						<Link href={EDITOR_PATH}>
							<Pencil aria-hidden />
							Edit links
						</Link>
					</Button>
				) : undefined}
			/>

			{sections.length === 0 ? (
				<EmptyState className="gap-3">
					<EmptyStateIcon className="size-12 rounded-full bg-code-accent-soft text-code-accent [&_svg]:size-6"><Bookmark /></EmptyStateIcon>
					<EmptyStateTitle>No important links yet</EmptyStateTitle>
					<EmptyStateDescription>{canEdit ? "Add the masterfile, shared folders and forms, grouped into categories." : "The admins will post shared sheets, folders and forms here."}</EmptyStateDescription>
					{canEdit ? <EmptyStateAction><Button asChild><Link href={EDITOR_PATH}><Plus aria-hidden />Add the first link</Link></Button></EmptyStateAction> : null}
				</EmptyState>
			) : (
				<DirectoryView sections={sections} />
			)}
		</div>
	);
}
