import Link from "next/link";
import { notFound } from "next/navigation";
import { Bookmark, Heart, ListMusic } from "lucide-react";
import { GalleryBrowser } from "@/components/gallery/gallery-browser";
import { PhotoListControls } from "@/components/gallery/photo-lists";
import { EmptyState, EmptyStateDescription, EmptyStateIcon, EmptyStateTitle } from "@/components/codeponents/empty-state";
import { countLabel } from "@/lib/gallery/view";
import { cn } from "@/lib/utils";
import { loadGalleryContext } from "../load";

export const dynamic = "force-dynamic";
export const metadata = { title: "Your photos" };

export default async function SavedPhotosPage({ searchParams }: { searchParams: Promise<{ collection?: string }> }) {
	const [params, context] = await Promise.all([searchParams, loadGalleryContext()]);
	const collection = params.collection ?? "saved";
	const lists = await context.gallery.lists(context.actor);
	const list = lists.find((entry) => entry.id === collection);
	if (collection !== "saved" && collection !== "liked" && !list) notFound();
	const view = await context.gallery.browse(context.actor, { sort: "recent", collection });
	const title = list?.name ?? (collection === "liked" ? "Liked by you" : "Saved");
	const options = [{ id: "saved", name: "Saved" }, { id: "liked", name: "Liked by you" }, ...lists];
	return (
		<GalleryBrowser
			title={title}
			crumbs={[{ label: "Gallery", href: "/portal/gallery" }, { label: title }]}
			meta={<span>Only you can see this{view.items.length ? ` · ${countLabel(view.items)}${view.items.length >= 120 ? ", the first 120" : ""}` : ""}</span>}
			folder={null}
			subfolders={[]}
			items={view.items}
			folderOptions={context.folderOptions}
			eventOptions={context.eventOptions}
			memberOptions={context.memberOptions}
			canManage={context.canManage}
			empty={<EmptyState className="gap-3">
				<EmptyStateIcon className="size-12 rounded-full bg-code-accent-soft text-code-accent [&_svg]:size-6">{collection === "liked" ? <Heart /> : list ? <ListMusic /> : <Bookmark />}</EmptyStateIcon>
				<EmptyStateTitle>{collection === "liked" ? "No liked photos yet" : list ? "This list is empty" : "No saved photos yet"}</EmptyStateTitle>
				<EmptyStateDescription>{collection === "liked" ? "Tap the heart on a photo to find it here." : list ? "Open a saved photo and choose this list from its bookmark." : "Tap the bookmark beside a photo’s heart to save it here."}</EmptyStateDescription>
			</EmptyState>}
		>
			<div className="grid min-w-0 gap-4">
				<nav aria-label="Your photo library" className="flex min-w-0 flex-wrap border-b border-code-line/35">
					{options.map((option) => <Link
						key={option.id}
						href={option.id === "saved" ? "/portal/gallery/saved" : `/portal/gallery/saved?collection=${option.id}`}
						aria-current={option.id === collection ? "page" : undefined}
						className={cn("inline-flex min-h-10 max-w-full items-center rounded-none border-b-2 px-3 py-2 text-sm font-medium [overflow-wrap:anywhere] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-code-ring/60", option.id === collection ? "border-code-accent text-code-ink" : "border-transparent text-code-muted hover:text-code-ink")}
					>{option.name}</Link>)}
				</nav>
				<PhotoListControls list={list} />
			</div>
		</GalleryBrowser>
	);
}
