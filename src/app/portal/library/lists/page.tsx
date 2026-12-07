import Link from "next/link";
import { notFound, redirect } from "next/navigation";
import { signInPath } from "@/server/auth/sign-in";
import { Bookmark, Layers, ListPlus, Users } from "lucide-react";
import { getRepositories } from "@/db";
import type { LibraryListSummary } from "@/db/repositories/library-lists";
import { LibraryHeader } from "@/components/library/library-header";
import { Badge } from "@/components/codeponents/badge";
import { EmptyState, EmptyStateDescription, EmptyStateIcon, EmptyStateTitle } from "@/components/codeponents/empty-state";
import { Item, ItemContent, ItemDescription, ItemMedia, ItemTitle } from "@/components/codeponents/item";
import { getActor } from "@/server/auth/actor";
import { isFeatureEnabled } from "@/server/features";
import { NewListForm } from "./new-list-form";

export const dynamic = "force-dynamic";

function ListRow({ list }: { list: LibraryListSummary }) {
	return (
		<li className="min-w-0">
			<Item asChild variant="outline" interactive className="items-start rounded-xl p-3 transition-colors hover:border-accent focus-visible:ring-ring">
				<Link href={`/portal/library/lists/${list.id}`}>
					<ItemMedia className="mt-1 size-4 rounded-full" style={{ backgroundColor: list.color }} aria-hidden />
					<ItemContent className="gap-1">
						<ItemTitle className="whitespace-normal [overflow-wrap:anywhere]">{list.name}</ItemTitle>
						{list.description.trim() ? <ItemDescription className="line-clamp-2 text-sm [overflow-wrap:anywhere]">{list.description}</ItemDescription> : null}
						<div className="flex flex-wrap items-center gap-2 text-xs text-muted-foreground">
						<span>
							{list.itemCount} {list.itemCount === 1 ? "item" : "items"}
						</span>
						{/* A collection is always shared, so it says Collection alone. */}
						{list.takenDownAt ? <Badge variant="warn">Taken down</Badge> : list.shared && !list.pinned ? <Badge variant="secondary">Shared</Badge> : null}
						{list.pinned && !list.takenDownAt ? <Badge variant="info">Collection</Badge> : null}
					</div>
					</ItemContent>
				</Link>
			</Item>
		</li>
	);
}

export default async function LibraryListsPage() {
	if (!isFeatureEnabled("library")) notFound();
	const actor = await getActor();
	if (!actor) redirect(await signInPath());

	const repositories = await getRepositories();
	const [{ owned, editable }, collections] = await Promise.all([
		repositories.libraryLists.myLists(actor).catch(() => ({ owned: [] as LibraryListSummary[], editable: [] as LibraryListSummary[] })),
		repositories.libraryLists.collections(actor).catch((): LibraryListSummary[] => []),
	]);
	// Saved is made the first time something is saved; until then it is described, not linked.
	const hasSaved = owned.some((list) => list.isDefault);

	return (
		<div className="mx-auto grid min-w-0 max-w-6xl gap-8">
			<div className="grid min-w-0 gap-4">
				<LibraryHeader current="lists" />
				<p className="max-w-[65ch] text-sm text-muted-foreground">Keep library items together, share a reading pack with members, or edit one with others.</p>
			</div>

			<section aria-labelledby="my-lists-title" className="grid min-w-0 gap-3">
				<h2 id="my-lists-title" className="flex items-center gap-2 font-heading font-normal text-code-group leading-7 tracking-normal text-code-ink">
					<Bookmark className="size-5 text-accent" aria-hidden />
					My lists
				</h2>
				<NewListForm />
				<ul className="grid gap-2 sm:grid-cols-2">
					{!hasSaved ? (
						<li className="min-w-0">
							<Item variant="outline" className="min-h-0 items-start border-dashed p-3">
								<ItemMedia className="mt-0.5 size-4"><Bookmark className="size-4" aria-hidden /></ItemMedia>
								<ItemContent>
									<ItemTitle>Saved</ItemTitle>
									<ItemDescription>Nothing saved yet. Tap Save on any library item and it will be here.</ItemDescription>
								</ItemContent>
							</Item>
						</li>
					) : null}
					{owned.map((list) => (
						<ListRow key={list.id} list={list} />
					))}
				</ul>
			</section>

			<section aria-labelledby="shared-lists-title" className="grid min-w-0 gap-3">
				<h2 id="shared-lists-title" className="flex items-center gap-2 font-heading font-normal text-code-group leading-7 tracking-normal text-code-ink">
					<Users className="size-5 text-accent" aria-hidden />
					Shared with me
				</h2>
				{editable.length === 0 ? (
					<EmptyState>
						<EmptyStateIcon><ListPlus /></EmptyStateIcon>
						<EmptyStateTitle>No shared lists yet</EmptyStateTitle>
						<EmptyStateDescription>When a member makes you an editor of their list, it shows up here.</EmptyStateDescription>
					</EmptyState>
				) : (
					<ul className="grid gap-2 sm:grid-cols-2">
						{editable.map((list) => (
							<ListRow key={list.id} list={list} />
						))}
					</ul>
				)}
			</section>

			<section aria-labelledby="collections-title" className="grid min-w-0 gap-3">
				<h2 id="collections-title" className="flex items-center gap-2 font-heading font-normal text-code-group leading-7 tracking-normal text-code-ink">
					<Layers className="size-5 text-accent" aria-hidden />
					Collections
				</h2>
				{collections.length === 0 ? (
					<EmptyState>
						<EmptyStateIcon><Layers /></EmptyStateIcon>
						<EmptyStateTitle>No collections yet</EmptyStateTitle>
						<EmptyStateDescription>Library moderators pin shared lists here as collections.</EmptyStateDescription>
					</EmptyState>
				) : (
					<ul className="grid gap-2 sm:grid-cols-2">
						{collections.map((list) => (
							<ListRow key={list.id} list={list} />
						))}
					</ul>
				)}
			</section>
		</div>
	);
}
