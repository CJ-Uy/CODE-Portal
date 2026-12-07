import { notFound, redirect } from "next/navigation";
import { signInPath } from "@/server/auth/sign-in";
import { Pin, Plus, Save, Trash2 } from "lucide-react";
import { AdminIntro } from "@/components/portal/admin-intro";
import { getRepositories } from "@/db";
import { Badge } from "@/components/codeponents/badge";
import { Button } from "@/components/codeponents/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/codeponents/card";
import { Checkbox } from "@/components/codeponents/checkbox";
import { Field, FieldGroup, FieldLabel } from "@/components/codeponents/field";
import { EmptyState, EmptyStateDescription, EmptyStateIcon, EmptyStateTitle } from "@/components/codeponents/empty-state";
import { Input } from "@/components/codeponents/input";
import { Textarea } from "@/components/codeponents/textarea";
import { Item, ItemContent, ItemDescription, ItemGroup, ItemTitle } from "@/components/codeponents/item";
import { getActor } from "@/server/auth/actor";
import { can } from "@/server/auth/permissions";
import { isFeatureEnabled } from "@/server/features";
import { createAnnouncementAction, deleteAnnouncementAction, updateAnnouncementAction } from "./actions";

export const dynamic = "force-dynamic";

export default async function AdminAnnouncementsPage() {
	if (!isFeatureEnabled("announcements")) notFound();
	const actor = await getActor();
	if (!actor) redirect(await signInPath());
	if (!can(actor, "announcement:manage")) redirect("/portal");

	const repositories = await getRepositories();
	const items = await repositories.announcements.listAll(actor).catch(() => []);

	return (
		<div className="grid gap-6">
			<AdminIntro title="Announcements" whoFor="Publish updates for the member feed" effect="Pinned announcements stay at the top of the feed" />
			<Card>
				<CardHeader>
					<CardTitle>New announcement</CardTitle>
					<CardDescription>Posts appear in every member&apos;s feed. Pinned posts stay at the top.</CardDescription>
				</CardHeader>
				<CardContent>
					<form action={createAnnouncementAction} className="grid gap-4">
						<FieldGroup>
							<div className="grid gap-4 sm:grid-cols-[160px_1fr]">
								<Field>
									<FieldLabel htmlFor="announcement-tag">Tag</FieldLabel>
									<Input id="announcement-tag" name="tag" defaultValue="CODE" maxLength={24} required />
								</Field>
								<Field>
									<FieldLabel htmlFor="announcement-title">Title</FieldLabel>
									<Input id="announcement-title" name="title" placeholder="Announcement title" maxLength={160} required />
								</Field>
							</div>
							<Field>
								<FieldLabel htmlFor="announcement-body">Body</FieldLabel>
								<Textarea id="announcement-body" name="body" rows={5} placeholder="Write the announcement. Blank lines start new paragraphs." required />
							</Field>
							<div className="flex flex-wrap items-end gap-6">
								<Field className="min-w-52">
									<FieldLabel htmlFor="announcement-audience">Audience label</FieldLabel>
									<Input id="announcement-audience" name="audience" defaultValue="All members" maxLength={80} required />
								</Field>
								<Field orientation="horizontal" className="flex min-h-10 items-center gap-2">
									<Checkbox id="announcement-pinned" name="pinned" />
									<FieldLabel htmlFor="announcement-pinned">Pin to top</FieldLabel>
								</Field>
							</div>
						</FieldGroup>
						<div>
							<Button type="submit">
								<Plus />
								Publish
							</Button>
						</div>
					</form>
				</CardContent>
			</Card>

			<div className="grid gap-4">
				<h2 className="font-heading font-normal text-code-group leading-7 tracking-normal text-code-ink">Published ({items.length})</h2>
				{items.length === 0 ? (
					<EmptyState className="min-h-40 rounded-xl border border-dashed border-border/70 bg-card px-5 py-6">
						<EmptyStateIcon><Pin /></EmptyStateIcon>
						<EmptyStateTitle>No announcements yet</EmptyStateTitle>
						<EmptyStateDescription>Publish an update above to share it with members.</EmptyStateDescription>
					</EmptyState>
				) : (
					<ItemGroup className="gap-3">
						{items.map((item) => (
							<Item key={item.id} variant="outline" className="grid items-start gap-4 p-4 sm:p-5">
								<div className="flex flex-wrap items-center gap-2">
									<Badge tone="info">{item.tag}</Badge>
									{item.pinned ? <Badge tone="neutral" dot>Pinned</Badge> : null}
								</div>
								<ItemContent>
									<ItemTitle className="whitespace-normal text-code-ink [overflow-wrap:anywhere]">{item.title}</ItemTitle>
									<ItemDescription>{item.audience}</ItemDescription>
								</ItemContent>
								<details className="sm:col-span-2">
									<summary className="cursor-pointer rounded-md py-2 text-sm font-medium text-accent focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring">Edit announcement</summary>
									<form action={updateAnnouncementAction} className="grid gap-4 border-t border-border/60 pt-4">
										<input type="hidden" name="id" value={item.id} />
										<FieldGroup>
											<div className="grid gap-3 sm:grid-cols-[160px_1fr]">
												<Field>
													<FieldLabel htmlFor={`announcement-${item.id}-tag`}>Tag</FieldLabel>
													<Input id={`announcement-${item.id}-tag`} name="tag" defaultValue={item.tag} maxLength={24} required />
												</Field>
												<Field>
													<FieldLabel htmlFor={`announcement-${item.id}-title`}>Title</FieldLabel>
													<Input id={`announcement-${item.id}-title`} name="title" defaultValue={item.title} maxLength={160} required />
												</Field>
											</div>
											<Field>
												<FieldLabel htmlFor={`announcement-${item.id}-body`}>Body</FieldLabel>
												<Textarea id={`announcement-${item.id}-body`} name="body" rows={4} defaultValue={item.body} required />
											</Field>
											<div className="flex flex-wrap items-end gap-6">
												<Field className="min-w-52">
													<FieldLabel htmlFor={`announcement-${item.id}-audience`}>Audience label</FieldLabel>
													<Input id={`announcement-${item.id}-audience`} name="audience" defaultValue={item.audience} maxLength={80} required />
												</Field>
												<Field orientation="horizontal" className="flex min-h-10 items-center gap-2">
													<Checkbox id={`announcement-${item.id}-pinned`} name="pinned" defaultChecked={item.pinned} />
													<FieldLabel htmlFor={`announcement-${item.id}-pinned`}>Pinned</FieldLabel>
												</Field>
											</div>
										</FieldGroup>
										<Button type="submit" variant="secondary" size="sm">
											<Save />
											Save changes
										</Button>
									</form>
									<form action={deleteAnnouncementAction}>
										<input type="hidden" name="id" value={item.id} />
										<Button type="submit" variant="ghost" size="sm" className="text-destructive">
											<Trash2 />
											Delete
										</Button>
									</form>
								</details>
							</Item>
						))}
					</ItemGroup>
				)}
			</div>
		</div>
	);
}
