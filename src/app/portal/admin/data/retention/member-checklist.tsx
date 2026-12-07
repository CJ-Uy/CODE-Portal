"use client";

import { useMemo, useState } from "react";
import { Checkbox } from "@/components/codeponents/checkbox";
import { EmptyState, EmptyStateDescription, EmptyStateIcon, EmptyStateTitle } from "@/components/codeponents/empty-state";
import { Item, ItemContent, ItemDescription, ItemTitle } from "@/components/codeponents/item";
import { ListToolbar } from "@/components/codeponents/list-toolbar";
import { Users } from "lucide-react";

export type MemberOption = { id: string; label: string; sublabel: string };

export function MemberChecklist({ members }: { members: MemberOption[] }) {
	const [query, setQuery] = useState("");
	const [selected, setSelected] = useState<Set<string>>(new Set());

	const filtered = useMemo(() => {
		const needle = query.trim().toLowerCase();
		if (!needle) return members;
		return members.filter(
			(m) => m.label.toLowerCase().includes(needle) || m.sublabel.toLowerCase().includes(needle),
		);
	}, [members, query]);

	function toggle(id: string, checked: boolean) {
		setSelected((prev) => {
			const next = new Set(prev);
			if (checked) next.add(id);
			else next.delete(id);
			return next;
		});
	}

	return (
		<div className="grid gap-3">
			<ListToolbar aria-label="Filter members" search={{ value: query, onValueChange: setQuery, label: "Search members", placeholder: "Search members by name or email" }} />
			<p className="text-sm text-muted-foreground">{selected.size} selected</p>
			<ul className="max-h-72 overflow-y-auto rounded-md border border-border p-2">
				{filtered.map((member) => (
					<li key={member.id}>
						<label className="block cursor-pointer">
							<Item variant={selected.has(member.id) ? "muted" : "default"} size="sm" className="rounded-lg">
							<Checkbox
								checked={selected.has(member.id)}
								onCheckedChange={(value) => toggle(member.id, value === true)}
							/>
							<ItemContent><ItemTitle className="overflow-visible text-clip whitespace-normal">{member.label}</ItemTitle><ItemDescription>{member.sublabel}</ItemDescription></ItemContent>
							</Item>
						</label>
					</li>
				))}
				{filtered.length === 0 ? (
					<li><EmptyState className="min-h-32"><EmptyStateIcon><Users /></EmptyStateIcon><EmptyStateTitle>No members match</EmptyStateTitle><EmptyStateDescription>Try another name or email.</EmptyStateDescription></EmptyState></li>
				) : null}
			</ul>
			{Array.from(selected).map((id) => (
				<input key={id} type="hidden" name="memberIds" value={id} />
			))}
		</div>
	);
}
