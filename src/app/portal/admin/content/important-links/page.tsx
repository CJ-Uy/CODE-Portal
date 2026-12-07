import Link from "next/link";
import { redirect } from "next/navigation";
import { Archive, ArrowDown, ArrowUp, ArrowUpRight, ChevronDown, FolderPlus, Plus, RotateCcw, Save } from "lucide-react";
import { AdminIntro } from "@/components/portal/admin-intro";
import { LinkKindTile } from "@/components/portal/link-kind-tile";
import { Button } from "@/components/codeponents/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/codeponents/card";
import { EmptyState, EmptyStateDescription, EmptyStateIcon, EmptyStateTitle } from "@/components/codeponents/empty-state";
import { Field, FieldGroup, FieldLabel } from "@/components/codeponents/field";
import { Input } from "@/components/codeponents/input";
import { Item, ItemContent, ItemDescription, ItemTitle } from "@/components/codeponents/item";
import { Select } from "@/components/codeponents/select";
import { getRepositories } from "@/db";
import type { ImportantLink, LinkCategory } from "@/db/repositories/important-links";
import { LINK_KIND_LABELS, LINK_KINDS, detectLinkKind, linkHost, linkKindOf } from "@/lib/link-kinds";
import { requireActor } from "@/server/auth/actor";
import { can } from "@/server/auth/permissions";
import {
	archiveCategoryAction,
	archiveLinkAction,
	createCategoryAction,
	createLinkAction,
	moveCategoryAction,
	moveLinkAction,
	renameCategoryAction,
	updateLinkAction,
} from "./actions";
import { CATEGORY_NAME_MAX, DESCRIPTION_MAX, TITLE_MAX } from "./input";
import { SubmitButton } from "./submit-button";

export const dynamic = "force-dynamic";

type CategoryOption = Pick<LinkCategory, "id" | "name">;
type FormAction = (formData: FormData) => Promise<void>;

const summaryClass =
	"flex cursor-pointer list-none items-start gap-3 rounded-lg focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 [&::-webkit-details-marker]:hidden";

export default async function ImportantLinksAdminPage() {
	const actor = await requireActor();
	if (!can(actor, "nav:configure")) redirect("/portal/admin");
	const repositories = await getRepositories();
	// Like quick links, important links have no shared-dev internal proxy; degrade to an empty editor instead of crashing.
	const directory = await repositories.importantLinks.listForEditing(actor).catch(() => ({ categories: [], uncategorized: [] }));

	const categories = directory.categories.filter((category) => !category.archivedAt);
	const archivedCategories = directory.categories.filter((category) => category.archivedAt);
	const options: CategoryOption[] = categories.map(({ id, name }) => ({ id, name }));
	const categoryNames = new Map(directory.categories.map((category) => [category.id, category.name]));
	const allLinks = [...directory.categories.flatMap((category) => category.links), ...directory.uncategorized];
	const archivedLinks = allLinks.filter((link) => link.archivedAt);
	const activeOther = directory.uncategorized.filter((link) => !link.archivedAt);
	const liveCount = categories.reduce((total, category) => total + category.links.filter((link) => !link.archivedAt).length, 0) + activeOther.length;

	return (
		<div className="grid min-w-0 gap-8">
			<AdminIntro title="Important links" whoFor="Choose the sheets, folders and forms members see on Important links" />

			<div className="grid min-w-0 items-start gap-6 xl:grid-cols-[minmax(0,2fr)_minmax(0,1fr)]">
				<section aria-labelledby="add-link" className="min-w-0">
					<Card>
						<CardHeader>
							<CardTitle id="add-link">Add a link</CardTitle>
							<CardDescription>Choose where it appears, then give members enough context to find it.</CardDescription>
						</CardHeader>
						<CardContent>
							<form action={createLinkAction} className="grid min-w-0 gap-4">
								<LinkFields categories={options} />
								<div>
									<SubmitButton icon={<Plus aria-hidden />}>Add link</SubmitButton>
								</div>
							</form>
						</CardContent>
					</Card>
				</section>
				<section aria-labelledby="add-category" className="min-w-0">
					<Card>
						<CardHeader>
							<CardTitle id="add-category">Add a category</CardTitle>
							<CardDescription>Members see categories as headings on the directory.</CardDescription>
						</CardHeader>
						<CardContent>
					<form action={createCategoryAction} className="grid min-w-0 gap-3">
						<Field>
							<FieldLabel htmlFor="category-name">Category name</FieldLabel>
							<Input id="category-name" name="name" required maxLength={CATEGORY_NAME_MAX} placeholder="e.g. Records and trackers" />
						</Field>
						<div>
							<SubmitButton variant="outline" icon={<FolderPlus aria-hidden />}>Add category</SubmitButton>
						</div>
					</form>
						</CardContent>
					</Card>
				</section>
			</div>

			<section aria-labelledby="directory" className="grid min-w-0 gap-5">
				<div className="flex min-w-0 flex-wrap items-end justify-between gap-3 border-b border-border/60 pb-3">
					<div className="min-w-0">
						<h2 id="directory" className="font-heading font-normal text-code-section leading-snug tracking-normal text-code-ink">What members see</h2>
						<p className="mt-1 text-sm text-muted-foreground">
							{liveCount} {liveCount === 1 ? "link" : "links"} in {categories.length} {categories.length === 1 ? "category" : "categories"}
						</p>
					</div>
					<Button asChild variant="outline" className="min-h-10">
						<Link href="/portal/important-links">
							Open member view
							<ArrowUpRight aria-hidden />
						</Link>
					</Button>
				</div>

				{categories.length === 0 && activeOther.length === 0 ? (
					<EmptyState className="min-h-40 rounded-xl border border-dashed border-border/70 bg-card px-5 py-6">
						<EmptyStateIcon><FolderPlus /></EmptyStateIcon>
						<EmptyStateTitle>Nothing to show members yet</EmptyStateTitle>
						<EmptyStateDescription>Start with a category such as Forms, then add links to it. Links without a category list under Other links.</EmptyStateDescription>
					</EmptyState>
				) : null}

				{categories.map((category, index) => {
					const links = category.links.filter((link) => !link.archivedAt);
					return (
						<section key={category.id} aria-label={category.name} className="grid min-w-0 gap-2">
							<div className="flex min-w-0 items-start gap-2">
								<MoveButtons action={moveCategoryAction} id={category.id} label={category.name} first={index === 0} last={index === categories.length - 1} />
								<details className="group min-w-0 flex-1">
									<summary className={`${summaryClass} items-center py-1.5`}>
										<span className="min-w-0 flex-1">
											<h3 className="font-heading font-normal text-code-group leading-7 tracking-normal text-code-ink text-balance [overflow-wrap:anywhere]">{category.name}</h3>
											<span className="text-sm text-muted-foreground">{links.length} {links.length === 1 ? "link" : "links"}</span>
										</span>
										<EditCue />
									</summary>
									<div className="mt-2 grid gap-3 rounded-xl border border-border/60 bg-card p-4">
										<form action={renameCategoryAction} className="flex min-w-0 flex-wrap items-end gap-2">
											<input type="hidden" name="id" value={category.id} />
											<Field className="min-w-0 flex-1 basis-56">
												<FieldLabel htmlFor={`category-${category.id}-name`}>Category name</FieldLabel>
												<Input id={`category-${category.id}-name`} name="name" required maxLength={CATEGORY_NAME_MAX} defaultValue={category.name} />
											</Field>
											<SubmitButton icon={<Save aria-hidden />}>Save name</SubmitButton>
										</form>
										<ArchiveForm action={archiveCategoryAction} id={category.id} label="Archive category" note="Hides it and its links from members. Restore it anytime." />
									</div>
								</details>
							</div>
							<LinkList links={links} options={options} empty={`No links here yet. Add one above and pick ${category.name}.`} />
						</section>
					);
				})}

				{activeOther.length > 0 ? (
					<section aria-labelledby="other-links" className="grid min-w-0 gap-2">
						<div className="py-1.5 pl-11">
							<h3 id="other-links" className="font-heading font-normal text-code-group leading-7 tracking-normal text-code-ink text-balance">Other links</h3>
							<p className="text-sm text-muted-foreground">Links without a category, listed last.</p>
						</div>
						<LinkList links={activeOther} options={options} />
					</section>
				) : null}
			</section>

			{archivedCategories.length > 0 || archivedLinks.length > 0 ? (
				<section aria-labelledby="archived" className="grid min-w-0 gap-3">
					<div>
						<h2 id="archived" className="font-heading font-normal text-code-section leading-snug tracking-normal text-code-ink">Archived</h2>
						<p className="mt-1 text-sm text-muted-foreground">Hidden from members. Restore puts each back where it was.</p>
					</div>
					<ul className="grid min-w-0 divide-y divide-border/50 overflow-hidden rounded-xl border border-border/60 bg-card">
						{archivedCategories.map((category) => {
							const hidden = category.links.filter((link) => !link.archivedAt).length;
							return (
								<li key={category.id}>
									<Item className="rounded-none px-3 py-3 sm:px-4">
										<ItemContent>
											<ItemTitle className="overflow-visible whitespace-normal [overflow-wrap:anywhere]">{category.name}</ItemTitle>
											<ItemDescription>Category with {hidden} hidden {hidden === 1 ? "link" : "links"}</ItemDescription>
										</ItemContent>
										<RestoreForm action={archiveCategoryAction} id={category.id} label={category.name} />
									</Item>
								</li>
							);
						})}
						{archivedLinks.map((link) => (
							<li key={link.id}>
								<Item className="rounded-none px-3 py-3 sm:px-4">
									<LinkKindTile kind={linkKindOf(link)} className="opacity-70" />
									<ItemContent>
										<ItemTitle className="overflow-visible whitespace-normal [overflow-wrap:anywhere]">{link.title}</ItemTitle>
										<ItemDescription className="[overflow-wrap:anywhere]">Link in {link.categoryId ? (categoryNames.get(link.categoryId) ?? "Other links") : "Other links"}</ItemDescription>
									</ItemContent>
									<RestoreForm action={archiveLinkAction} id={link.id} label={link.title} />
								</Item>
							</li>
						))}
					</ul>
				</section>
			) : null}
		</div>
	);
}

function LinkList({ links, options, empty }: { links: ImportantLink[]; options: CategoryOption[]; empty?: string }) {
	if (links.length === 0) {
		return empty ? (
			<EmptyState className="ml-11 min-h-32 rounded-xl border border-dashed border-border/70 px-4 py-5">
				<EmptyStateIcon><FolderPlus /></EmptyStateIcon>
				<EmptyStateTitle>No links in this category</EmptyStateTitle>
				<EmptyStateDescription>{empty}</EmptyStateDescription>
			</EmptyState>
		) : null;
	}
	return (
		<ul className="grid min-w-0 divide-y divide-border/50 overflow-hidden rounded-xl border border-border/60 bg-card">
			{links.map((link, index) => (
				<li key={link.id}>
					<Item className="items-start gap-2 rounded-none py-3 pl-2 pr-3 sm:pr-4">
						<MoveButtons action={moveLinkAction} id={link.id} label={link.title} first={index === 0} last={index === links.length - 1} />
						<details className="group min-w-0 flex-1">
						<summary className={summaryClass}>
							<LinkKindTile kind={linkKindOf(link)} />
							<span className="min-w-0 flex-1">
								<span className="block font-medium leading-6 [overflow-wrap:anywhere]">{link.title}</span>
								{link.description ? <span className="block text-sm leading-5 text-muted-foreground [overflow-wrap:anywhere]">{link.description}</span> : null}
								<span className="mt-1 flex flex-wrap items-center gap-x-2 gap-y-1 text-xs text-muted-foreground">
									<span className="min-w-0">
										{LINK_KIND_LABELS[linkKindOf(link)]} <span aria-hidden>·</span> <span className="[overflow-wrap:anywhere]">{linkHost(link.url)}</span>
									</span>
								</span>
							</span>
							<EditCue />
						</summary>
						<div className="mt-3 grid gap-4 border-t border-border/60 pt-4">
							<form action={updateLinkAction} className="grid min-w-0 gap-4">
								<input type="hidden" name="id" value={link.id} />
								<LinkFields categories={options} link={link} />
								<div>
									<SubmitButton icon={<Save aria-hidden />}>Save changes</SubmitButton>
								</div>
							</form>
							<ArchiveForm action={archiveLinkAction} id={link.id} label="Archive link" note="Hides it from the directory. Restore it anytime." />
						</div>
					</details>
					</Item>
				</li>
			))}
		</ul>
	);
}

function LinkFields({ categories, link }: { categories: CategoryOption[]; link?: ImportantLink }) {
	const fieldId = `important-link-${link?.id ?? "new"}`;
	return (
		<FieldGroup className="grid min-w-0 gap-4 sm:grid-cols-2">
			<Field>
				<FieldLabel htmlFor={`${fieldId}-title`}>Title</FieldLabel>
				<Input id={`${fieldId}-title`} name="title" required maxLength={TITLE_MAX} defaultValue={link?.title} placeholder="e.g. Masterfile" />
			</Field>
			<Field>
				<FieldLabel htmlFor={`${fieldId}-url`}>Link</FieldLabel>
				<Input
					id={`${fieldId}-url`}
					name="url"
					type="url"
					inputMode="url"
					required
					pattern="https?://.+"
					title="Start the link with https://"
					defaultValue={link?.url}
					placeholder="https://docs.google.com/spreadsheets/..."
				/>
			</Field>
			<Field>
				<FieldLabel htmlFor={`${fieldId}-category`}>Category</FieldLabel>
				<Select id={`${fieldId}-category`} name="categoryId" defaultValue={link?.categoryId ?? ""} className="min-w-0">
					<option value="">No category (Other links)</option>
					{categories.map((category) => (
						<option key={category.id} value={category.id}>
							{category.name}
						</option>
					))}
				</Select>
			</Field>
			<Field>
				<FieldLabel htmlFor={`${fieldId}-kind`}>Type</FieldLabel>
				<Select id={`${fieldId}-kind`} name="kind" defaultValue={link?.kind ?? ""} className="min-w-0">
					<option value="">{link ? `Detect from the link (${LINK_KIND_LABELS[detectLinkKind(link.url)]})` : "Detect from the link"}</option>
					{LINK_KINDS.map((kind) => (
						<option key={kind} value={kind}>
							{LINK_KIND_LABELS[kind]}
						</option>
					))}
				</Select>
			</Field>
			<Field className="sm:col-span-2">
				<FieldLabel htmlFor={`${fieldId}-description`}>Description <span className="font-normal text-muted-foreground">(optional)</span></FieldLabel>
				<Input id={`${fieldId}-description`} name="description" maxLength={DESCRIPTION_MAX} defaultValue={link?.description ?? ""} placeholder="What members use it for, in one line" />
			</Field>
		</FieldGroup>
	);
}

function MoveButtons({ action, id, label, first, last }: { action: FormAction; id: string; label: string; first: boolean; last: boolean }) {
	return (
		<div className="flex shrink-0 flex-col">
			{(["up", "down"] as const).map((direction) => (
				<form key={direction} action={action}>
					<input type="hidden" name="id" value={id} />
					<input type="hidden" name="direction" value={direction} />
					<SubmitButton
						variant="ghost"
						size="icon"
						className="size-9 text-muted-foreground hover:bg-secondary hover:text-accent"
						disabled={direction === "up" ? first : last}
						aria-label={`Move ${label} ${direction}`}
						title={direction === "up" ? "Move up" : "Move down"}
						icon={direction === "up" ? <ArrowUp aria-hidden /> : <ArrowDown aria-hidden />}
					/>
				</form>
			))}
		</div>
	);
}

function EditCue() {
	return (
		<span className="inline-flex shrink-0 items-center gap-1 pt-0.5 text-sm font-medium text-accent">
			Edit
			<ChevronDown className="size-4 transition-transform group-open:rotate-180 motion-reduce:transition-none" aria-hidden />
		</span>
	);
}

function ArchiveForm({ action, id, label, note }: { action: FormAction; id: string; label: string; note: string }) {
	return (
		<form action={action} className="flex min-w-0 flex-wrap items-center gap-x-3 gap-y-1 border-t border-border/60 pt-3">
			<input type="hidden" name="id" value={id} />
			<input type="hidden" name="intent" value="archive" />
			<SubmitButton variant="outline" size="sm" className="min-h-9" icon={<Archive aria-hidden />}>
				{label}
			</SubmitButton>
			<span className="min-w-0 text-xs text-muted-foreground">{note}</span>
		</form>
	);
}

function RestoreForm({ action, id, label }: { action: FormAction; id: string; label: string }) {
	return (
		<form action={action}>
			<input type="hidden" name="id" value={id} />
			<input type="hidden" name="intent" value="restore" />
			<SubmitButton variant="outline" size="sm" className="min-h-9" aria-label={`Restore ${label}`} icon={<RotateCcw aria-hidden />}>
				Restore
			</SubmitButton>
		</form>
	);
}
