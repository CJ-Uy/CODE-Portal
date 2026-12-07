"use client";

import { useId, useState, useTransition } from "react";
import { Bookmark, Plus } from "lucide-react";
import type { LibraryListSummary } from "@/db/repositories/library-lists";
import { Button } from "@/components/codeponents/button";
import { Checkbox } from "@/components/codeponents/checkbox";
import { DialogTitle } from "@/components/codeponents/dialog";
import { Field, FieldError, FieldLabel } from "@/components/codeponents/field";
import { Input } from "@/components/codeponents/input";
import { Item } from "@/components/codeponents/item";
import { actionErrorMessage } from "@/app/portal/library/editor-input";
import { saveToNewListAction, toggleSaveAction } from "@/app/portal/library/item-actions";
import { cn } from "@/lib/utils";
import { Modal } from "./modal";

type Entry = { id: string; name: string };

/** The member's default list is always the entry "saved", whether or not it exists yet: the action creates it on first use. */
const SAVED = "saved";

/** Only the viewer's own default list is "their Saved list"; another member's default list that they edit is an ordinary one. */
const isOwnSaved = (list: LibraryListSummary) => list.isDefault && list.role === "owner";

/** Saved first (under whatever name its owner gave it), then the member's other lists and the lists they edit. A list a moderator took down cannot take new items. */
function entriesFor(lists: LibraryListSummary[]): Entry[] {
	const saved = lists.find(isOwnSaved);
	return [{ id: SAVED, name: saved?.name ?? "Saved" }, ...lists.filter((list) => !isOwnSaved(list) && !list.takenDownAt).map((list) => ({ id: list.id, name: list.name }))];
}

/** The Save button and its list picker: one tap per list, "New list" at the bottom. An item can sit in several lists. */
export function SavePicker({ itemId, lists, savedIn }: { itemId: string; lists: LibraryListSummary[]; savedIn: string[] }) {
	const titleId = useId();
	const nameInputId = useId();
	const [open, setOpen] = useState(false);
	const [saved, setSaved] = useState(() => {
		const defaultId = lists.find(isOwnSaved)?.id;
		return new Set(savedIn.map((id) => (id === defaultId ? SAVED : id)));
	});
	const [added, setAdded] = useState<Entry[]>([]);
	const [name, setName] = useState("");
	const [error, setError] = useState("");
	const [busy, setBusy] = useState<string | null>(null);
	const [, startTransition] = useTransition();

	const base = entriesFor(lists);
	// A list made here shows at once; once the page re-renders it arrives in `lists` too, so it is listed only once.
	const entries = [...base, ...added.filter((entry) => !base.some((known) => known.id === entry.id))];
	// Only the lists shown count: the item may also sit in a list that is hidden here, and the button must match what is ticked.
	const anySaved = entries.some((entry) => saved.has(entry.id));

	const mark = (id: string, on: boolean) =>
		setSaved((current) => {
			const next = new Set(current);
			if (on) next.add(id);
			else next.delete(id);
			return next;
		});

	const toggle = (entry: Entry) => {
		const next = !saved.has(entry.id);
		setError("");
		setBusy(entry.id);
		mark(entry.id, next);
		startTransition(async () => {
			try {
				await toggleSaveAction({ itemId, listId: entry.id, saved: next });
			} catch (e) {
				mark(entry.id, !next);
				setError(actionErrorMessage(e, "Could not update that list. Try again."));
			} finally {
				setBusy(null);
			}
		});
	};

	const create = () => {
		const trimmed = name.trim();
		if (!trimmed) return;
		setError("");
		setBusy("new");
		startTransition(async () => {
			try {
				const { listId } = await saveToNewListAction({ itemId, name: trimmed });
				setAdded((current) => [...current, { id: listId, name: trimmed }]);
				mark(listId, true);
				setName("");
			} catch (e) {
				setError(actionErrorMessage(e, "Could not create the list. Try again."));
			} finally {
				setBusy(null);
			}
		});
	};

	return (
		<>
			<Button type="button" variant={anySaved ? "default" : "outline"} aria-haspopup="dialog" onClick={() => setOpen(true)}>
				<Bookmark className={anySaved ? "fill-current" : undefined} aria-hidden />
				{anySaved ? "Saved" : "Save"}
			</Button>
			<Modal open={open} onOpenChange={setOpen} labelledBy={titleId}>
				<div className="grid gap-4 p-5">
					<DialogTitle id={titleId}>
						Save to a list
					</DialogTitle>
					<ul className="grid gap-2">
						{entries.map((entry) => (
							<li key={entry.id}>
								<Item
									role="checkbox"
									aria-checked={saved.has(entry.id)}
									aria-disabled={busy === entry.id || undefined}
									onClick={() => { if (busy !== entry.id) toggle(entry); }}
									className={cn("min-h-11 cursor-pointer rounded-lg border border-border p-3 text-sm", saved.has(entry.id) && "border-primary bg-secondary/50")}
								>
									<Checkbox checked={saved.has(entry.id)} disabled aria-hidden tabIndex={-1} className="pointer-events-none" />
									<span className="min-w-0 [overflow-wrap:anywhere]">{entry.name}</span>
								</Item>
							</li>
						))}
					</ul>
					<form
						className="flex items-end gap-2"
						onSubmit={(event) => {
							event.preventDefault();
							create();
						}}
					>
						<Field className="min-w-0 flex-1 gap-1">
							<FieldLabel htmlFor={nameInputId}>New list</FieldLabel>
							<Input id={nameInputId} value={name} onChange={(event) => setName(event.target.value)} maxLength={100} placeholder="List name" className="min-w-0" />
						</Field>
						<Button type="submit" variant="secondary" disabled={!name.trim() || busy === "new"}>
							<Plus aria-hidden />
							Add
						</Button>
					</form>
					<FieldError className="[overflow-wrap:anywhere]">
						{error}
					</FieldError>
					<div className="flex justify-end">
						<Button type="button" onClick={() => setOpen(false)}>
							Done
						</Button>
					</div>
				</div>
			</Modal>
		</>
	);
}
