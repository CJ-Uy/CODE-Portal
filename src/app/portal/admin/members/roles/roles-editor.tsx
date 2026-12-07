"use client";

import { useRouter } from "next/navigation";
import { useEffect, useState, useTransition } from "react";
import { Pencil, Save, Search, ShieldPlus, X } from "lucide-react";
import { Badge } from "@/components/codeponents/badge";
import { Button } from "@/components/codeponents/button";
import { Checkbox } from "@/components/codeponents/checkbox";
import { EmptyState, EmptyStateDescription, EmptyStateIcon, EmptyStateTitle } from "@/components/codeponents/empty-state";
import { Field, FieldLabel } from "@/components/codeponents/field";
import { ListToolbar } from "@/components/codeponents/list-toolbar";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/codeponents/table";
import type { AdminEntry, AssignableRole, InvitedEntry } from "@/db/repositories/roles";
import type { Member } from "@/db/types";
import type { RoleKey } from "@/server/auth/permissions";
import {
	loadMemberRolesAction,
	saveMemberRolesAction,
	savePendingRolesAction,
	searchInvitedAction,
	searchMembersAction,
} from "./actions";

/**
 * One editor drives both cases. A member has an id and a baseVersion for conflict
 * detection; an invited email has neither, because nobody holds those roles yet and there
 * is no member row to point at until they first sign in.
 */
type Editor =
	| { kind: "member"; memberId: string; displayName: string; baseVersion: string; original: RoleKey[]; desired: Set<RoleKey> }
	| { kind: "invited"; email: string; displayName: string; desired: Set<RoleKey> };

export function RolesManager({
	admins,
	assignableRoles,
	canGrantSuper,
	actorMemberId,
}: {
	admins: AdminEntry[];
	assignableRoles: AssignableRole[];
	canGrantSuper: boolean;
	actorMemberId: string;
}) {
	const router = useRouter();
	const [filter, setFilter] = useState("");
	const [results, setResults] = useState<Member[]>([]);
	const [invited, setInvited] = useState<InvitedEntry[]>([]);
	const [searching, setSearching] = useState(false);
	const [searchFailed, setSearchFailed] = useState(false);
	const [editor, setEditor] = useState<Editor | null>(null);
	const [message, setMessage] = useState<string | null>(null);
	const [pending, startTransition] = useTransition();

	const labelOf = new Map(assignableRoles.map((role) => [role.key, role.label]));
	const memberName = (m: Member) => m.fullName || m.name || m.email;

	const q = filter.trim().toLowerCase();
	const shown = q
		? admins.filter(
				(a) =>
					a.displayName.toLowerCase().includes(q) ||
					a.email.toLowerCase().includes(q) ||
					a.roleKeys.some((k) => (labelOf.get(k) ?? k).toLowerCase().includes(q)),
			)
		: admins;

	// One search box for both lists. The admin table filters as you type, and the same
	// query then looks through everyone else, so finding someone who is not an admin yet
	// does not mean discovering a second search box first.
	const adminIds = new Set(admins.map((a) => a.memberId));
	const nonAdminResults = results.filter((m) => !adminIds.has(m.id));

	useEffect(() => {
		const term = filter.trim();
		// Short queries simply never fetch. Any stale results stay in state but are gated
		// out of the render below, which avoids clearing state from inside the effect.
		if (term.length < 2) return;

		// cancelled guards against an earlier, slower query overwriting a later one.
		let cancelled = false;
		// Debounced so typing a name is not one request per keystroke. Both lists are
		// searched together, because someone you are looking for might not have signed in.
		const timer = setTimeout(() => {
			setSearching(true);
			Promise.all([searchMembersAction(term), searchInvitedAction(term).catch(() => [])])
				.then(([members, invitedRows]) => {
					if (cancelled) return;
					setResults(members);
					setInvited(invitedRows);
					setSearchFailed(false);
				})
				.catch(() => {
					if (cancelled) return;
					setResults([]);
					setInvited([]);
					setSearchFailed(true);
				})
				.finally(() => {
					if (!cancelled) setSearching(false);
				});
		}, 250);

		return () => {
			cancelled = true;
			clearTimeout(timer);
		};
	}, [filter]);

	function openEditor(memberId: string, displayName: string) {
		setMessage(null);
		startTransition(async () => {
			const { roleKeys, baseVersion } = await loadMemberRolesAction(memberId);
			setEditor({ kind: "member", memberId, displayName, baseVersion, original: roleKeys, desired: new Set(roleKeys) });
		});
	}

	function openInvitedEditor(email: string, roleKeys: RoleKey[]) {
		setMessage(null);
		setEditor({ kind: "invited", email, displayName: email, desired: new Set(roleKeys) });
	}

	function toggle(key: RoleKey, on: boolean) {
		setEditor((prev) => {
			if (!prev) return prev;
			const desired = new Set(prev.desired);
			if (on) desired.add(key);
			else desired.delete(key);
			return { ...prev, desired };
		});
	}

	function save() {
		if (!editor) return;
		const desiredRoleKeys = [...editor.desired];

		if (editor.kind === "invited") {
			setMessage(null);
			startTransition(async () => {
				try {
					await savePendingRolesAction({ email: editor.email, desiredRoleKeys });
					setEditor(null);
					setMessage(
						desiredRoleKeys.length > 0
							? "Saved. They will have these roles the first time they sign in."
							: "Saved. No roles are waiting for them now.",
					);
					router.refresh();
				} catch (error) {
					setMessage(error instanceof Error ? error.message : "Could not save.");
				}
			});
			return;
		}

		const removingOwn = editor.memberId === actorMemberId && editor.original.some((k) => !editor.desired.has(k));
		if (removingOwn && !window.confirm("This removes your own access. Continue?")) return;
		setMessage(null);
		startTransition(async () => {
			try {
				await saveMemberRolesAction({ memberId: editor.memberId, baseVersion: editor.baseVersion, desiredRoleKeys });
				setEditor(null);
				setMessage("Saved.");
				router.refresh();
			} catch (error) {
				setMessage(error instanceof Error ? error.message : "Could not save.");
			}
		});
	}

	return (
		<div className="grid gap-4">
			<Field className="max-w-2xl">
				<FieldLabel>Search admins and members</FieldLabel>
				<ListToolbar
					aria-label="Search admins and members"
					search={{ value: filter, onValueChange: setFilter, label: "Search admins and members", placeholder: "Search by name, email, or role" }}
				/>
				<p className="text-xs text-muted-foreground">
					Search for a member to grant access, or filter the current admins by role.
				</p>
			</Field>

			{q.length >= 2 && (nonAdminResults.length > 0 || searching || searchFailed) ? (
				<div className="grid gap-3 rounded-xl border border-border p-4">
					<div className="flex items-center gap-2">
						<p className="text-sm font-medium">Not an admin yet</p>
						{searching ? <span className="text-xs text-muted-foreground">Searching…</span> : null}
					</div>
					{searchFailed ? (
						<p className="text-sm text-muted-foreground">Search is unavailable right now.</p>
					) : nonAdminResults.length === 0 && !searching ? (
						<p className="text-sm text-muted-foreground">No other members match.</p>
					) : (
						<div className="divide-y divide-border/60">
							{nonAdminResults.map((m) => (
								<div key={m.id} className="flex min-w-0 flex-wrap items-center justify-between gap-3 py-3 first:pt-0 last:pb-0">
									<div className="min-w-0 flex-1">
										<p className="break-words text-sm font-medium">{memberName(m)}</p>
										<p className="break-all text-xs text-muted-foreground">{m.email}</p>
										{/* Pending and inactive members are searchable here, so label them rather
										    than leaving an admin to wonder why someone looks unfamiliar. */}
										{m.status !== "active" ? (
											<Badge className="mt-1 capitalize" tone={m.status === "pending" ? "warning" : "neutral"}>{m.status}</Badge>
										) : null}
									</div>
									<Button
										type="button"
										size="sm"
										variant="outline"
										className="shrink-0"
										onClick={() => openEditor(m.id, memberName(m))}
										disabled={pending}
									>
										<ShieldPlus className="size-4" /> Add as admin
									</Button>
								</div>
							))}
						</div>
					)}
				</div>
			) : null}

			{q.length >= 2 && invited.length > 0 ? (
				<div className="grid gap-2 rounded-xl border border-border p-4">
					<div className="grid gap-0.5">
						<p className="text-sm font-medium">Invited, not signed in yet</p>
						<p className="text-xs text-muted-foreground">
							Roles granted here apply the first time they sign in, so they arrive able to do the job.
						</p>
					</div>
					<div className="divide-y divide-border/60">
						{invited.map((entry) => (
							<div key={entry.email} className="flex min-w-0 flex-wrap items-center justify-between gap-3 py-3 first:pt-0 last:pb-0">
								<div className="min-w-0 flex-1">
									<p className="break-all text-sm font-medium">{entry.email}</p>
									{entry.roleKeys.length > 0 ? (
										<span className="mt-1 flex flex-wrap gap-x-3 gap-y-1">
											{entry.roleKeys.map((k) => (
												<Badge key={k} className="text-xs">
													{labelOf.get(k) ?? k}
												</Badge>
											))}
										</span>
									) : null}
								</div>
								<Button
									type="button"
									size="sm"
									variant="outline"
									className="shrink-0"
									onClick={() => openInvitedEditor(entry.email, entry.roleKeys)}
									disabled={pending}
								>
									<ShieldPlus className="size-4" /> {entry.roleKeys.length > 0 ? "Edit waiting roles" : "Grant roles"}
								</Button>
							</div>
						))}
					</div>
				</div>
			) : null}

			{editor ? (
				<div className="grid gap-3 rounded-xl border border-accent/50 bg-accent/5 p-4">
					<div className="grid gap-0.5">
						<p className="font-medium">Roles for {editor.displayName}</p>
						{editor.kind === "invited" ? (
							<p className="text-xs text-muted-foreground">
								They have not signed in yet. These apply automatically on their first sign-in.
							</p>
						) : null}
					</div>
					<div className="grid gap-2">
						{assignableRoles.map((role) => {
							const disabled = !role.assignable || (role.key === "super" && !canGrantSuper);
							return (
								<label key={role.key} className="flex items-start gap-3 border-b border-border/40 py-2 text-sm last:border-0">
									<Checkbox
										checked={editor.desired.has(role.key)}
										disabled={disabled}
										onCheckedChange={(checked) => toggle(role.key, checked === true)}
									/>
									<span>
										<span className="font-medium">{role.label}</span>
										{role.assignable ? null : <span className="ml-1 text-xs text-muted-foreground">(coming soon)</span>}
										<span className="block text-muted-foreground">{role.description}</span>
									</span>
								</label>
							);
						})}
					</div>
					<div className="flex flex-wrap items-center gap-3">
						<Button type="button" onClick={save} disabled={pending}>
							<Save className="size-4" /> Save changes
						</Button>
						<Button type="button" variant="outline" onClick={() => setEditor(null)}>
							<X className="size-4" /> Cancel
						</Button>
						{message ? <span className="text-sm text-muted-foreground">{message}</span> : null}
					</div>
				</div>
			) : message ? (
				<p className="text-sm text-muted-foreground">{message}</p>
			) : null}

			<section aria-labelledby="current-admins" className="grid min-w-0 gap-3">
				<h2 id="current-admins" className="font-heading font-normal text-code-group leading-7 tracking-normal text-code-ink text-balance">Current admins <span className="ml-1 font-sans text-sm font-normal text-muted-foreground">({shown.length})</span></h2>
				<div className="min-w-0 rounded-xl border border-border/60 bg-card">
					<Table aria-label="Current admins">
						<TableHeader className="bg-secondary/25">
							<TableRow>
								<TableHead>Member</TableHead>
								<TableHead className="hidden md:table-cell">Email</TableHead>
								<TableHead>Roles</TableHead>
								<TableHead className="text-right">Action</TableHead>
							</TableRow>
						</TableHeader>
						<TableBody>
							{shown.length === 0 ? (
								<TableRow>
									<TableCell colSpan={4} className="p-0">
										<EmptyState className="min-h-40 py-6">
											<EmptyStateIcon><Search /></EmptyStateIcon>
											<EmptyStateTitle>{admins.length === 0 ? "No admins yet" : "No matches"}</EmptyStateTitle>
											<EmptyStateDescription>{admins.length === 0 ? "Search for a member above to grant access." : "Try another name, email, or role."}</EmptyStateDescription>
										</EmptyState>
									</TableCell>
								</TableRow>
							) : (
								shown.map((a) => (
									<TableRow key={a.memberId}>
										<TableCell className="max-w-40 font-medium">
											{a.displayName}
											{a.memberId === actorMemberId ? <span className="ml-1 text-xs text-muted-foreground">(you)</span> : null}
											<span className="mt-1 block break-all text-xs font-normal text-muted-foreground md:hidden">{a.email}</span>
										</TableCell>
										<TableCell className="hidden text-muted-foreground md:table-cell">{a.email}</TableCell>
										<TableCell>
											<div className="flex flex-wrap gap-x-3 gap-y-1">
												{a.roleKeys.map((k) => (
													<Badge key={k}>{labelOf.get(k) ?? k}</Badge>
												))}
											</div>
										</TableCell>
										<TableCell className="text-right">
											<Button type="button" size="sm" variant="outline" onClick={() => openEditor(a.memberId, a.displayName)}>
												<Pencil className="size-4" /> Edit
											</Button>
										</TableCell>
									</TableRow>
								))
							)}
						</TableBody>
					</Table>
				</div>
			</section>
		</div>
	);
}
