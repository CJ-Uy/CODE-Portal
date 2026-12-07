"use client";

import { Check, LoaderCircle, UserPlus, Users } from "lucide-react";
import { useRouter } from "next/navigation";
import type { FormEvent } from "react";
import { useState, useTransition } from "react";
import { Button } from "@/components/codeponents/button";
import { Field, FieldLabel } from "@/components/codeponents/field";
import { Input } from "@/components/codeponents/input";
import { Textarea } from "@/components/codeponents/textarea";
import { parseEmailColumn } from "@/lib/roster-emails";
import { bulkAddMembersAction, inviteMemberAction, type BulkAddResult } from "./actions";

export function AddMembers() {
	const router = useRouter();
	const [bulk, setBulk] = useState(false);
	const [email, setEmail] = useState("");
	const [raw, setRaw] = useState("");
	const [result, setResult] = useState<BulkAddResult | null>(null);
	const [oneAdded, setOneAdded] = useState(false);
	const [pending, startTransition] = useTransition();
	const preview = parseEmailColumn(raw);
	const overCap = preview.valid.length > 500;

	function submitOne(event: FormEvent<HTMLFormElement>) {
		event.preventDefault();
		const formData = new FormData(event.currentTarget);
		setOneAdded(false);
		startTransition(async () => {
			try {
				await inviteMemberAction(formData);
				setEmail("");
				setOneAdded(true);
				router.refresh();
			} catch (error) {
				window.alert(error instanceof Error ? error.message : "Could not add member.");
			}
		});
	}

	function submitBulk() {
		setResult(null);
		startTransition(async () => {
			try {
				const next = await bulkAddMembersAction({ raw });
				setResult(next);
				setRaw("");
			} catch (error) {
				window.alert(error instanceof Error ? error.message : "Bulk add failed.");
			}
		});
	}

	return (
		<div className="grid gap-3">
			<div className="flex flex-wrap items-center gap-2">
				<Button type="button" variant={!bulk ? "default" : "outline"} aria-pressed={!bulk} onClick={() => setBulk(false)}>
					<UserPlus className="size-4" />
					Add one
				</Button>
				<Button type="button" variant={bulk ? "default" : "outline"} aria-pressed={bulk} onClick={() => setBulk(true)}>
					<Users className="size-4" />
					Add bulk
				</Button>
			</div>

			{bulk ? (
				<div className="grid max-w-2xl gap-3">
					<Field>
						<FieldLabel htmlFor="bulk-emails">Paste a column of emails</FieldLabel>
						<Textarea
							id="bulk-emails"
							value={raw}
							onChange={(event) => setRaw(event.target.value)}
							rows={5}
							placeholder={"member1@example.com\nmember2@example.com"}
						/>
					</Field>
					<div className="flex flex-wrap items-center gap-3 text-sm text-muted-foreground">
						<span>
							{preview.valid.length} valid, {preview.dedupedInput} duplicate, {preview.invalid.length} invalid
						</span>
						<Button type="button" size="sm" onClick={submitBulk} disabled={pending || preview.valid.length === 0 || overCap}>
							<Users className="size-4" />
							Add {preview.valid.length}
						</Button>
						{overCap ? <span className="text-destructive">Max 500 emails per batch.</span> : null}
					</div>
					{preview.invalid.length > 0 ? (
						<details className="text-sm">
							<summary className="cursor-pointer text-muted-foreground">Show invalid emails</summary>
							<pre className="mt-1 overflow-x-auto rounded bg-secondary/40 p-2 text-xs">{preview.invalid.join("\n")}</pre>
						</details>
					) : null}
					{result ? <p className="text-sm text-foreground">Processed {result.processed} email(s).</p> : null}
				</div>
			) : (
				<form onSubmit={submitOne} className="flex flex-wrap items-end gap-2">
					<Field className="min-w-0 flex-1 sm:max-w-xs">
						<FieldLabel htmlFor="new-member-email">Member email</FieldLabel>
						<Input
							id="new-member-email"
							name="email"
							type="email"
							value={email}
							onChange={(event) => {
								setEmail(event.target.value);
								setOneAdded(false);
							}}
							placeholder="member@example.com"
							required
							disabled={pending}
						/>
					</Field>
					<Button type="submit" disabled={pending} aria-label={pending ? "Adding member" : undefined}>
						{pending ? <LoaderCircle className="size-4 animate-spin motion-reduce:animate-none" aria-hidden="true" /> : null}
						{pending ? "Adding…" : "Add one"}
					</Button>
					{oneAdded ? (
						<span role="status" className="inline-flex items-center gap-1 text-sm text-accent">
							<Check className="size-4" aria-hidden="true" /> Member added.
						</span>
					) : null}
				</form>
			)}
		</div>
	);
}
