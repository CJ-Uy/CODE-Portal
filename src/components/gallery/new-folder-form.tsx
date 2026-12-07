"use client";

import { useState } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { SheetDescription, SheetHeader, SheetTitle } from "@/components/ui/sheet";

export function NewFolderForm({ parentName, onCreate }: { parentName: string; onCreate(name: string): Promise<unknown> }) {
	const [name, setName] = useState("");
	const [saving, setSaving] = useState(false);
	return (
		<form
			className="grid gap-4"
			onSubmit={async (event) => {
				event.preventDefault();
				setSaving(true);
				await onCreate(name);
				setSaving(false);
			}}
		>
			<SheetHeader>
				<SheetTitle className="font-heading text-xl">New album</SheetTitle>
				<SheetDescription>Inside {parentName}. Anyone can add to it, rename it or move it.</SheetDescription>
			</SheetHeader>
			<div className="grid gap-4 px-4">
				<label className="grid gap-1.5 text-sm font-medium">
					Name
					<Input autoFocus required maxLength={120} value={name} onChange={(event) => setName(event.target.value)} placeholder="Leadership Summit, Day 1" />
				</label>
				<Button type="submit" disabled={saving || !name.trim()}>
					{saving ? "Creating..." : "Create album"}
				</Button>
			</div>
		</form>
	);
}
