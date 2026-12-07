"use client";

import { useEffect, useMemo, useRef, useState, useTransition, type FormEvent } from "react";
import { useRouter } from "next/navigation";
import { Check, FileUp, LoaderCircle, Pencil, Plus, Save, Search, Trash2, X } from "lucide-react";
import { Button } from "@/components/codeponents/button";
import { EmptyState, EmptyStateDescription, EmptyStateIcon, EmptyStateTitle } from "@/components/codeponents/empty-state";
import { Field, FieldDescription, FieldLabel } from "@/components/codeponents/field";
import { Input } from "@/components/codeponents/input";
import { Item, ItemContent, ItemDescription, ItemGroup, ItemTitle } from "@/components/codeponents/item";
import { ListToolbar } from "@/components/codeponents/list-toolbar";
import { Select } from "@/components/codeponents/select";
import { TreeView, type TreeViewItem } from "@/components/codeponents/tree-view";
import { Textarea } from "@/components/codeponents/textarea";
import type { MentsAdminPerson } from "@/db/contract/ments";
import { mentorLine } from "@/lib/ments";
import { mutateMentsAction } from "./actions";

export function MentsEditor({ people }: { people: MentsAdminPerson[] }) {
	const router = useRouter();
	const nameInput = useRef<HTMLInputElement>(null);
	const [editing, setEditing] = useState<MentsAdminPerson | null>(null);
	const [selectedId, setSelectedId] = useState<string>();
	const [query, setQuery] = useState("");
	const [raw, setRaw] = useState("");
	const [pending, startTransition] = useTransition();
	const [result, setResult] = useState<{ message?: string; error?: string }>({});
	const [removing, setRemoving] = useState<string | null>(null);
	const matches = people.filter((person) => `${person.name} ${person.cohort ?? ""}`.toLowerCase().includes(query.toLowerCase()));
	const byId = new Map(people.map((person) => [person.id, person]));
	const treeItems = useMemo(() => buildMentsTreeItems(people), [people]);
	const selected = people.find((person) => person.id === selectedId) ?? null;
	const mentors = editing ? people.filter((person) => person.id !== editing.id && !mentorLine(people, person.id).some((ancestor) => ancestor.id === editing.id)) : people;
	useEffect(() => { if (editing) nameInput.current?.focus(); }, [editing]);

	function mutate(kind: "save" | "remove" | "import", value: unknown) {
		setResult({});
		startTransition(async () => {
			try {
				const next = await mutateMentsAction({ kind, value });
				setResult(next);
				if (!next.error) { setEditing(null); setRemoving(null); if (kind === "import") setRaw(""); if (kind === "remove") setSelectedId(undefined); router.refresh(); }
			} catch { setResult({ error: "Could not reach the server. Try again." }); }
		});
	}

	function save(event: FormEvent<HTMLFormElement>) {
		event.preventDefault();
		const data = new FormData(event.currentTarget);
		mutate("save", { id: editing?.id, name: data.get("name"), cohort: data.get("cohort") || null, mentorId: data.get("mentorId") || null, memberEmail: data.get("memberEmail") || null });
	}

	return <div className="grid min-w-0 gap-6">
		{result.error ? <p role="alert" className="rounded-md border border-destructive p-3 text-sm">{result.error}</p> : null}
		{result.message ? <p role="status" className="flex items-center gap-2 text-sm"><Check className="size-4" />{result.message}</p> : null}
		<form key={editing?.id ?? `new-${people.length}`} onSubmit={save} className="grid gap-4 rounded-lg border bg-card p-5">
			<h2 className="font-heading font-normal text-code-group leading-7 tracking-normal text-code-ink">{editing ? `Edit ${editing.name}` : "Add a person"}</h2>
			<div className="grid gap-4 sm:grid-cols-2">
				<Field><FieldLabel htmlFor="ments-person-name">Name</FieldLabel><Input id="ments-person-name" ref={nameInput} name="name" required maxLength={100} defaultValue={editing?.name ?? ""} /></Field>
				<Field><FieldLabel htmlFor="ments-person-cohort">Cohort (optional)</FieldLabel><Input id="ments-person-cohort" name="cohort" maxLength={40} defaultValue={editing?.cohort ?? ""} placeholder="e.g. Batch 2026" /></Field>
				<Field><FieldLabel htmlFor="ments-person-mentor">Ments</FieldLabel><Select id="ments-person-mentor" name="mentorId" defaultValue={editing?.mentorId ?? ""}><option value="">No ments recorded (branch root)</option>{mentors.map((person) => <option key={person.id} value={person.id}>{person.name}</option>)}</Select></Field>
				<Field><FieldLabel htmlFor="ments-person-email">Portal email (optional)</FieldLabel><Input id="ments-person-email" name="memberEmail" type="email" maxLength={254} defaultValue={editing?.memberEmail ?? ""} /><FieldDescription>Links an existing account to My line. Only admins see this email.</FieldDescription></Field>
			</div>
			<div className="flex flex-wrap gap-2"><Button disabled={pending} type="submit">{pending ? <LoaderCircle className="size-4 animate-spin" /> : editing ? <Save className="size-4" /> : <Plus className="size-4" />}{editing ? "Save person" : "Add person"}</Button>{editing ? <Button disabled={pending} type="button" variant="ghost" onClick={() => setEditing(null)}><X className="size-4" /> Cancel edit</Button> : null}</div>
		</form>
		<details className="min-w-0 border-b pb-4"><summary className="cursor-pointer py-2 font-medium">Import from Sheets</summary><div className="grid gap-3 pt-3"><p className="text-sm text-muted-foreground">Copy two columns: mentee name, then ments name. Paste up to 200 rows. Existing people are matched by name; import stops if a saved ments conflicts. Edit those people individually.</p><Field><FieldLabel htmlFor="ments-import-rows">Mentee and ments columns</FieldLabel><Textarea id="ments-import-rows" value={raw} onChange={(event) => setRaw(event.target.value)} maxLength={64 * 1024} rows={6} placeholder={"Mentee\tMents\nAlex Reyes\tJamie Santos"} /></Field><Button disabled={pending || !raw.trim()} className="justify-self-start" onClick={() => mutate("import", { raw })}><FileUp className="size-4" /> Import relationships</Button></div></details>
		<section aria-label="People in the tree" className="grid min-w-0 gap-3"><div className="flex flex-wrap items-center justify-between gap-3"><h2 className="font-heading font-normal text-code-group leading-7 tracking-normal text-code-ink">People ({people.length})</h2></div>
			<ListToolbar aria-label="Search people to edit" search={{ value: query, onValueChange: setQuery, label: "Search people to edit", placeholder: "Search people" }} />
			{query.trim() ? (
				matches.length ? (
					<ItemGroup>
						{matches.map((person) => (
							<Item key={person.id} asChild variant={selectedId === person.id ? "muted" : "outline"} size="sm" interactive>
								<button type="button" className="min-w-0 text-left" onClick={() => { setSelectedId(person.id); setRemoving(null); }}>
									<ItemContent>
										<ItemTitle className="break-words">{person.name}</ItemTitle>
										<ItemDescription className="break-words">Ments: {byId.get(person.mentorId ?? "")?.name ?? "None recorded"}{person.memberId ? " · Portal account linked" : ""}</ItemDescription>
									</ItemContent>
								</button>
							</Item>
						))}
					</ItemGroup>
				) : (
					<EmptyState className="min-h-40 rounded-xl border border-dashed"><EmptyStateIcon><Search /></EmptyStateIcon><EmptyStateTitle>No matching people</EmptyStateTitle><EmptyStateDescription>Try another name or cohort.</EmptyStateDescription></EmptyState>
				)
			) : treeItems.length ? (
				<div className="grid min-w-0 gap-3">
					<TreeView
						aria-label="Ments relationships"
						items={treeItems}
						value={selectedId}
						onValueChange={(id) => { setSelectedId(id); setRemoving(null); }}
						defaultExpandedIds={treeItems.map((item) => item.id)}
						className="max-h-[30rem] overflow-y-auto rounded-xl border border-border bg-card p-2"
					/>
				</div>
			) : (
				<EmptyState className="min-h-40 rounded-xl border border-dashed"><EmptyStateIcon><Search /></EmptyStateIcon><EmptyStateTitle>No people yet</EmptyStateTitle><EmptyStateDescription>Add a person or import the mentor map to start.</EmptyStateDescription></EmptyState>
			)}
			{selected ? (
				<div className="flex min-w-0 flex-wrap items-center justify-between gap-3 rounded-xl border border-border/70 bg-card p-3 sm:px-4">
					<div className="min-w-0">
						<p className="break-words text-sm font-medium">{selected.name}</p>
						<p className="break-words text-xs text-muted-foreground">Ments: {byId.get(selected.mentorId ?? "")?.name ?? "None recorded"}{selected.memberId ? " · Portal account linked" : ""}</p>
					</div>
					<div className="flex flex-wrap gap-2">
						<Button disabled={pending} variant="outline" size="sm" onClick={() => setEditing(selected)}><Pencil /> Edit</Button>
						{removing === selected.id ? <><Button disabled={pending} variant="destructive" size="sm" onClick={() => mutate("remove", { id: selected.id })}><Trash2 /> Confirm remove</Button><Button variant="ghost" size="sm" onClick={() => setRemoving(null)}><X /> Cancel</Button></> : <Button disabled={pending || people.some((child) => child.mentorId === selected.id)} variant="ghost" size="sm" title={people.some((child) => child.mentorId === selected.id) ? "Move mentees before removing this person." : undefined} onClick={() => setRemoving(selected.id)}><Trash2 /> Remove</Button>}
					</div>
				</div>
			) : null}
		</section>
	</div>;
}

function buildMentsTreeItems(people: MentsAdminPerson[]): TreeViewItem[] {
	const byId = new Map(people.map((person) => [person.id, person]));
	const childrenByMentor = new Map<string, MentsAdminPerson[]>();
	for (const person of people) {
		if (!person.mentorId) continue;
		childrenByMentor.set(person.mentorId, [...(childrenByMentor.get(person.mentorId) ?? []), person]);
	}
	const visited = new Set<string>();
	const build = (person: MentsAdminPerson, ancestors = new Set<string>()): TreeViewItem | null => {
		if (ancestors.has(person.id) || visited.has(person.id)) return null;
		visited.add(person.id);
		const nextAncestors = new Set(ancestors).add(person.id);
		const children = (childrenByMentor.get(person.id) ?? [])
			.map((child) => build(child, nextAncestors))
			.filter((child): child is TreeViewItem => child !== null);
		return {
			id: person.id,
			label: person.name,
			description: [person.cohort, person.memberId ? "Portal account linked" : undefined].filter(Boolean).join(" · ") || undefined,
			...(children.length ? { children } : {}),
		};
	};
	const roots = people.filter((person) => !person.mentorId || !byId.has(person.mentorId));
	const items = roots.map((person) => build(person)).filter((item): item is TreeViewItem => item !== null);
	for (const person of people) {
		if (!visited.has(person.id)) {
			const item = build(person);
			if (item) items.push(item);
		}
	}
	return items;
}
