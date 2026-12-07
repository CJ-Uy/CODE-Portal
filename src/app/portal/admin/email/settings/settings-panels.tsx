"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState, useTransition } from "react";
import { ArrowDown, ArrowUp, Plus, Save } from "lucide-react";
import { Badge } from "@/components/codeponents/badge";
import { Button } from "@/components/codeponents/button";
import { Field, FieldDescription, FieldLabel, FieldLegend, FieldSet } from "@/components/codeponents/field";
import { Input } from "@/components/codeponents/input";
import { Select } from "@/components/codeponents/select";
import { Sheet, SheetContent, SheetDescription, SheetHeader, SheetTitle } from "@/components/codeponents/sheet";
import { Textarea } from "@/components/codeponents/textarea";
import { useToast } from "@/components/codeponents/toast";
import type { EmailCategoryRow, EmailSenderRow } from "@/db/repositories/email-settings";
import { cn } from "@/lib/utils";
import {
	moveCategoryAction,
	saveCategoryAction,
	saveSenderAction,
	setCategoryArchivedAction,
	setSenderArchivedAction,
} from "../actions";

type Editing =
	| { kind: "sender"; row: Partial<EmailSenderRow> }
	| { kind: "category"; row: Partial<EmailCategoryRow> }
	| null;

export function SettingsPanels({ senders, categories }: { senders: EmailSenderRow[]; categories: EmailCategoryRow[] }) {
	const router = useRouter();
	const toast = useToast();
	const [editing, setEditing] = useState<Editing>(null);
	const [showArchived, setShowArchived] = useState(false);
	const [pending, startTransition] = useTransition();
	const activeSenders = senders.filter((s) => !s.archivedAt);
	const visibleSenders = showArchived ? senders : activeSenders;
	const activeCategories = categories.filter((c) => !c.archivedAt);
	const visibleCategories = showArchived ? categories : activeCategories;

	const run = (task: () => Promise<{ ok: boolean; error?: string }>, success: string, undo?: () => void) =>
		startTransition(async () => {
			const result = await task();
			if (!result.ok) {
				toast({ message: result.error ?? "Something went wrong." });
				return;
			}
			toast({ message: success, action: undo ? { label: "Undo", onClick: undo } : undefined });
			setEditing(null);
			router.refresh();
		});

	return (
		<div className="grid gap-6">
			<label className="flex items-center gap-2 justify-self-end text-sm text-muted-foreground">
				<input type="checkbox" checked={showArchived} onChange={(e) => setShowArchived(e.target.checked)} className="size-4 accent-[#06192F]" />
				Show archived
			</label>

			<section className="grid gap-3 rounded-xl border border-border bg-card p-4">
				<div className="flex flex-wrap items-start justify-between gap-3">
					<div className="min-w-0">
						<h2 className="font-heading font-normal text-code-group leading-7 tracking-normal text-code-ink">Senders</h2>
						<p className="text-sm text-muted-foreground">Use an @ateneocode.org address enabled for sending.</p>
					</div>
					<Button variant="outline" onClick={() => setEditing({ kind: "sender", row: {} })}>
						<Plus />
						Add sender
					</Button>
				</div>
				<ul className="grid divide-y divide-border">
					{visibleSenders.length === 0 ? <li className="py-3 text-sm text-muted-foreground">No senders yet. Add one to start sending.</li> : null}
					{visibleSenders.map((s) => (
						<li key={s.id} className={cn("row-enter flex min-w-0 flex-wrap items-center gap-3 py-3", s.archivedAt && "opacity-60")}>
							<div className="grid min-w-0 flex-1 basis-full sm:basis-40">
								<span className="min-w-0 break-all font-medium">{s.displayName}</span>
								<span className="min-w-0 break-all text-sm text-muted-foreground">{s.address}</span>
							</div>
							<Button variant="ghost" size="sm" aria-label={`Edit ${s.displayName}`} onClick={() => setEditing({ kind: "sender", row: s })}>
								Edit
							</Button>
							<Button
								variant="ghost"
								size="sm"
								aria-label={`${s.archivedAt ? "Restore" : "Archive"} ${s.displayName}`}
								disabled={pending}
								onClick={() =>
									run(
										() => setSenderArchivedAction(s.id, !s.archivedAt),
										s.archivedAt ? "Sender restored." : "Sender archived.",
										s.archivedAt ? undefined : () => run(() => setSenderArchivedAction(s.id, false), "Sender restored."),
									)
								}
							>
								{s.archivedAt ? "Restore" : "Archive"}
							</Button>
						</li>
					))}
				</ul>
			</section>

			<section className="grid gap-3 rounded-xl border border-border bg-card p-4">
				<div className="flex flex-wrap items-start justify-between gap-3">
					<div className="min-w-0">
						<h2 className="font-heading font-normal text-code-group leading-7 tracking-normal text-code-ink">Categories</h2>
						<p className="text-sm text-muted-foreground">Members see these, in this order, on their email preferences page.</p>
					</div>
					<Button variant="outline" onClick={() => setEditing({ kind: "category", row: { required: false } })}>
						<Plus />
						Add category
					</Button>
				</div>
				<ul className="grid divide-y divide-border">
					{visibleCategories.length === 0 ? <li className="py-3 text-sm text-muted-foreground">No categories yet. Every email needs one.</li> : null}
					{visibleCategories.map((c) => {
						const index = activeCategories.findIndex((a) => a.id === c.id);
						return (
						<li key={c.id} className={cn("row-enter flex min-w-0 flex-wrap items-center gap-3 py-3", c.archivedAt && "opacity-60")}>
							<div className="grid min-w-0 flex-1 basis-full gap-0.5 sm:basis-40">
								<span className="flex min-w-0 items-center gap-2 font-medium">
									<span className="min-w-0 break-all">{c.name}</span>
									{c.required ? (
										<Badge tone="info" appearance="minimal" dot className="shrink-0">Required</Badge>
									) : (
										<span className="shrink-0 text-xs font-normal text-muted-foreground">Optional</span>
									)}
								</span>
								{c.description ? <span className="min-w-0 break-all text-sm text-muted-foreground">{c.description}</span> : null}
							</div>
							<div className="flex items-center gap-1">
								<Button variant="ghost" size="icon" aria-label={`Move ${c.name} up`} disabled={pending || !!c.archivedAt || index === 0} onClick={() => run(() => moveCategoryAction(c.id, "up"), "Order saved.")}>
									<ArrowUp />
								</Button>
								<Button
									variant="ghost"
									size="icon"
									aria-label={`Move ${c.name} down`}
									disabled={pending || !!c.archivedAt || index === activeCategories.length - 1}
									onClick={() => run(() => moveCategoryAction(c.id, "down"), "Order saved.")}
								>
									<ArrowDown />
								</Button>
								<Button variant="ghost" size="sm" aria-label={`Edit ${c.name}`} onClick={() => setEditing({ kind: "category", row: c })}>
									Edit
								</Button>
								<Button
									variant="ghost"
									size="sm"
									aria-label={`${c.archivedAt ? "Restore" : "Archive"} ${c.name}`}
									disabled={pending}
									onClick={() =>
										run(
											() => setCategoryArchivedAction(c.id, !c.archivedAt),
											c.archivedAt ? "Category restored." : "Category archived.",
											c.archivedAt ? undefined : () => run(() => setCategoryArchivedAction(c.id, false), "Category restored."),
										)
									}
								>
									{c.archivedAt ? "Restore" : "Archive"}
								</Button>
							</div>
						</li>
						);
					})}
				</ul>
				<Link href="/portal/mail/preferences" className="justify-self-start text-sm text-accent underline-offset-2 hover:underline">
					Preview the member preferences page
				</Link>
			</section>

			<Sheet open={editing !== null} onOpenChange={(open) => (open ? null : setEditing(null))}>
				<SheetContent>
					{editing?.kind === "sender" ? (
						<form
							className="grid gap-4 p-4"
							onSubmit={(e) => {
								e.preventDefault();
								const data = new FormData(e.currentTarget);
								run(
									() =>
										saveSenderAction({
											id: editing.row.id,
											address: String(data.get("address") ?? ""),
											displayName: String(data.get("displayName") ?? ""),
										}),
									"Sender saved.",
								);
							}}
						>
							<SheetHeader className="p-0">
								<SheetTitle>{editing.row.id ? "Edit sender" : "Add sender"}</SheetTitle>
								<SheetDescription>Members see the display name in their inbox.</SheetDescription>
							</SheetHeader>
							<Field>
								<FieldLabel htmlFor="email-sender-display-name">Display name</FieldLabel>
								<Input id="email-sender-display-name" name="displayName" defaultValue={editing.row.displayName ?? ""} placeholder="CODE Events" maxLength={80} required />
							</Field>
							<Field>
								<FieldLabel htmlFor="email-sender-address">Address</FieldLabel>
								<Input id="email-sender-address" name="address" type="email" defaultValue={editing.row.address ?? ""} placeholder="events@ateneocode.org" required />
							</Field>
							<Button type="submit" disabled={pending}>
								<Save />Save sender
							</Button>
						</form>
					) : null}
					{editing?.kind === "category" ? (
						<form
							className="grid gap-4 p-4"
							onSubmit={(e) => {
								e.preventDefault();
								const data = new FormData(e.currentTarget);
								run(
									() =>
										saveCategoryAction({
											id: editing.row.id,
											name: String(data.get("name") ?? ""),
											description: String(data.get("description") ?? ""),
											required: data.get("required") === "required",
											defaultSenderId: String(data.get("defaultSenderId") ?? "") || null,
										}),
									"Category saved.",
								);
							}}
						>
							<SheetHeader className="p-0">
								<SheetTitle>{editing.row.id ? "Edit category" : "Add category"}</SheetTitle>
								<SheetDescription>Required categories reach every member. Optional ones can be turned off.</SheetDescription>
							</SheetHeader>
							<Field>
								<FieldLabel htmlFor="email-category-name">Name</FieldLabel>
								<Input id="email-category-name" name="name" defaultValue={editing.row.name ?? ""} placeholder="Newsletter" maxLength={60} required />
							</Field>
							<Field>
								<FieldLabel htmlFor="email-category-description">What members get</FieldLabel>
								<Textarea id="email-category-description" name="description" defaultValue={editing.row.description ?? ""} rows={3} maxLength={200} placeholder="Monthly news and opportunities." />
								<FieldDescription>Describe the messages sent in this category.</FieldDescription>
							</Field>
							<FieldSet className="gap-2">
								<FieldLegend>Can members turn it off?</FieldLegend>
								{[
									{ value: "optional", label: "Optional", hint: "Members can turn it off." },
									{ value: "required", label: "Required", hint: "Announcements and memos. Always delivered." },
								].map((option) => (
									<label
										key={option.value}
										className="flex cursor-pointer items-start gap-3 rounded-lg border border-border p-3 transition-colors has-[:checked]:border-primary has-[:checked]:bg-secondary/50"
									>
										<input
											type="radio"
											name="required"
											value={option.value}
											defaultChecked={(editing.row.required ? "required" : "optional") === option.value}
											className="mt-1 accent-[#06192F]"
										/>
										<span className="grid">
											<span className="font-medium">{option.label}</span>
											<span className="text-sm text-muted-foreground">{option.hint}</span>
										</span>
									</label>
								))}
							</FieldSet>
							<Field>
								<FieldLabel htmlFor="email-category-sender">Default sender</FieldLabel>
								<Select
									id="email-category-sender"
									name="defaultSenderId"
									defaultValue={editing.row.defaultSenderId ?? ""}
								>
									<option value="">None</option>
									{activeSenders.map((s) => (
										<option key={s.id} value={s.id}>
											{s.displayName} ({s.address})
										</option>
									))}
								</Select>
							</Field>
							<Button type="submit" disabled={pending}>
								<Save />Save category
							</Button>
						</form>
					) : null}
				</SheetContent>
			</Sheet>
		</div>
	);
}
