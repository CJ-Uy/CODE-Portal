"use client";

import { useId, useState } from "react";
import { Trash2 } from "lucide-react";
import { Button } from "@/components/codeponents/button";
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/components/codeponents/dialog";
import { EmptyState, EmptyStateDescription, EmptyStateIcon, EmptyStateTitle } from "@/components/codeponents/empty-state";
import { Field, FieldLabel } from "@/components/codeponents/field";
import { Input } from "@/components/codeponents/input";
import { Item } from "@/components/codeponents/item";
import { Select } from "@/components/codeponents/select";
import { deleteTagAction, mergeTagsAction, regroupTagAction, renameTagAction } from "./actions";
import { TAG_NAME_MAX } from "./input";
import { deleteTagText, mergeTagText, usedByText } from "./rows";
import type { TagGroup, TagRow } from "./rows";
import { RowError, useRun } from "./use-run";

/** Every control is checked again on the server; the page only shows it to library moderators. */

const UNGROUPED = "Ungrouped";

type Ask = { kind: "delete"; tag: TagRow } | { kind: "merge"; from: TagRow; into: TagRow };

export function TagManager({ groups }: { groups: TagGroup[] }) {
	const { pending, error, run, clearError } = useRun();
	const [ask, setAsk] = useState<Ask | null>(null);
	const groupList = useId();
	const allTags = groups.flatMap((group) => group.tags);

	const close = () => {
		setAsk(null);
		clearError();
	};

	const confirm = () => {
		if (!ask) return;
		if (ask.kind === "delete") run(() => deleteTagAction({ tagId: ask.tag.id }), "Tag deleted.", close);
		else run(() => mergeTagsAction({ fromId: ask.from.id, intoId: ask.into.id }), "Tags merged.", close);
	};

	if (allTags.length === 0) {
		return <EmptyState className="rounded-xl border border-dashed"><EmptyStateIcon><Trash2 /></EmptyStateIcon><EmptyStateTitle>No tags yet</EmptyStateTitle><EmptyStateDescription>Members create tags from the library editor.</EmptyStateDescription></EmptyState>;
	}

	return (
		<div className="grid min-w-0 gap-6">
			<datalist id={groupList}>
				{groups.map((group) => (
					<option key={group.groupName} value={group.groupName} />
				))}
			</datalist>

			{groups.map((group) => (
				<section key={group.groupName} aria-label={`${group.groupName} tags`} className="grid min-w-0 gap-2">
					<h2 className="min-w-0 [overflow-wrap:anywhere] font-heading font-normal text-code-group leading-7 tracking-normal text-code-ink">{group.groupName}</h2>
					<ul className="grid min-w-0 gap-2">
						{group.tags.map((tag) => (
							// Keyed by what it shows, so a rename or a move that just landed resets the row's fields to the saved values.
							<TagItem key={`${tag.id}:${tag.name}:${tag.groupName}`} tag={tag} groups={groups} groupList={groupList} onAsk={setAsk} />
						))}
					</ul>
				</section>
			))}

			<Dialog open={ask !== null} onOpenChange={(open) => !open && !pending && close()}>
				{ask ? (
					<DialogContent showCloseButton={!pending}>
						<DialogHeader>
						<DialogTitle>
							{ask.kind === "delete" ? "Delete this tag?" : "Merge these tags?"}
						</DialogTitle>
						<DialogDescription className="min-w-0 [overflow-wrap:anywhere]">
							{ask.kind === "delete" ? deleteTagText(ask.tag.name, ask.tag.itemCount) : mergeTagText(ask.from.name, ask.into.name, ask.from.itemCount)}
						</DialogDescription>
						</DialogHeader>
						<RowError message={error} />
						<DialogFooter>
							<Button type="button" variant="outline" disabled={pending} onClick={close}>
								Cancel
							</Button>
							<Button
								type="button"
								className={ask.kind === "delete" ? "bg-destructive text-destructive-foreground hover:bg-destructive/90" : undefined}
								disabled={pending}
								onClick={confirm}
							>
								{pending ? "Working..." : ask.kind === "delete" ? "Delete tag" : "Merge tags"}
							</Button>
						</DialogFooter>
					</DialogContent>
				) : null}
			</Dialog>
		</div>
	);
}

function TagItem({ tag, groups, groupList, onAsk }: { tag: TagRow; groups: TagGroup[]; groupList: string; onAsk: (ask: Ask) => void }) {
	const { pending, error, run } = useRun();
	const [open, setOpen] = useState(false);
	const [name, setName] = useState(tag.name);
	const [group, setGroup] = useState(tag.groupName);
	const [mergeInto, setMergeInto] = useState("");
	const panel = useId();
	const nameId = useId();
	const groupId = useId();
	const mergeId = useId();
	const into = groups.flatMap((candidate) => candidate.tags).find((candidate) => candidate.id === mergeInto);

	return (
		<li><Item variant="outline" className="min-w-0 items-stretch gap-0 overflow-hidden p-0 flex-col">
			<div className="flex min-w-0 flex-wrap items-center gap-x-3 gap-y-2 px-3 py-3">
				<p className="min-w-0 flex-[1_1_8rem] [overflow-wrap:anywhere] font-medium">{tag.name}</p>
				<span className="shrink-0 text-xs text-muted-foreground">{usedByText(tag.itemCount)}</span>
				<Button type="button" size="sm" variant="outline" aria-expanded={open} aria-controls={panel} onClick={() => setOpen(!open)}>
					{open ? "Close" : "Manage"}
				</Button>
			</div>

			{open ? (
				<div id={panel} className="grid min-w-0 gap-4 border-t border-border p-3 sm:grid-cols-2">
					<form
						className="grid min-w-0 gap-1"
						onSubmit={(event) => {
							event.preventDefault();
							run(() => renameTagAction({ tagId: tag.id, name }), "Tag renamed.");
						}}
					>
						<Field><FieldLabel htmlFor={nameId}>Name</FieldLabel><Input id={nameId} value={name} maxLength={TAG_NAME_MAX} disabled={pending} onChange={(event) => setName(event.target.value)} /></Field>
						<div>
							<Button type="submit" size="sm" variant="outline" disabled={pending || !name.trim() || name.trim() === tag.name}>
								Rename
							</Button>
						</div>
					</form>

					<form
						className="grid min-w-0 gap-1"
						onSubmit={(event) => {
							event.preventDefault();
							run(() => regroupTagAction({ tagId: tag.id, groupName: group }), "Tag moved.");
						}}
					>
						<Field><FieldLabel htmlFor={groupId}>Group</FieldLabel><Input
								id={groupId}
								value={group}
								list={groupList}
								maxLength={TAG_NAME_MAX}
								placeholder={UNGROUPED}
								disabled={pending}
								onChange={(event) => setGroup(event.target.value)}
							/>
						</Field>
						<div>
							<Button type="submit" size="sm" variant="outline" disabled={pending || (group.trim() || UNGROUPED) === tag.groupName}>
								Move
							</Button>
						</div>
					</form>

					<div className="grid min-w-0 gap-1">
						<Field><FieldLabel htmlFor={mergeId}>Merge into</FieldLabel><Select id={mergeId} value={mergeInto} disabled={pending} onChange={(event) => setMergeInto(event.target.value)}>
								<option value="">Choose a tag</option>
								{groups.map((candidate) => {
									const others = candidate.tags.filter((other) => other.id !== tag.id);
									return others.length === 0 ? null : (
										<optgroup key={candidate.groupName} label={candidate.groupName}>
											{others.map((other) => (
												<option key={other.id} value={other.id}>
													{other.name}
												</option>
											))}
										</optgroup>
									);
								})}
							</Select></Field>
						<div>
							<Button type="button" size="sm" variant="outline" disabled={pending || !into} onClick={() => into && onAsk({ kind: "merge", from: tag, into })}>
								Merge...
							</Button>
						</div>
					</div>

					<div className="grid content-end gap-1">
						<div>
							<Button
								type="button"
								size="sm"
								variant="outline"
								className="border-destructive/40 text-destructive"
								disabled={pending}
								onClick={() => onAsk({ kind: "delete", tag })}
							>
								<Trash2 aria-hidden />
								Delete tag...
							</Button>
						</div>
					</div>

					<div className="sm:col-span-2">
						<RowError message={error} />
					</div>
				</div>
			) : null}
		</Item></li>
	);
}
