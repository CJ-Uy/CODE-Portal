"use client";

import { useOptimistic, useTransition } from "react";
import { Lock, Mail } from "lucide-react";
import type { PreferenceRow } from "@/db/repositories/email-member";
import { Badge } from "@/components/codeponents/badge";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/codeponents/card";
import { EmptyState, EmptyStateDescription, EmptyStateIcon, EmptyStateTitle } from "@/components/codeponents/empty-state";
import { Item, ItemActions, ItemContent, ItemDescription, ItemGroup, ItemTitle } from "@/components/codeponents/item";
import { Switch } from "@/components/codeponents/switch";
import { useToast } from "@/components/codeponents/toast";
import { setOptOutAction } from "../actions";

export function PreferencesList({ rows }: { rows: PreferenceRow[] }) {
	const toast = useToast();
	const [, startTransition] = useTransition();
	const [optimistic, setOptimistic] = useOptimistic(rows, (current, change: { id: string; optedOut: boolean }) =>
		current.map((r) => (r.id === change.id ? { ...r, optedOut: change.optedOut } : r)),
	);
	const required = optimistic.filter((r) => r.required);
	const optional = optimistic.filter((r) => !r.required);

	// Undo re-enters toggle, so a failed undo surfaces its own error toast.
	const toggle = (row: PreferenceRow, optedOut: boolean) =>
		startTransition(async () => {
			setOptimistic({ id: row.id, optedOut });
			const result = await setOptOutAction(row.id, optedOut);
			if (!result.ok) return toast({ message: result.error });
			toast({
				message: optedOut ? `${row.name} turned off.` : `${row.name} turned on.`,
				action: { label: "Undo", onClick: () => toggle(row, !optedOut) },
			});
		});

	if (optimistic.length === 0) {
		return (
			<EmptyState className="rounded-2xl border border-dashed border-code-line/40">
				<EmptyStateIcon><Mail aria-hidden="true" /></EmptyStateIcon>
				<EmptyStateTitle>No email categories yet</EmptyStateTitle>
				<EmptyStateDescription>There are no preferences to change right now.</EmptyStateDescription>
			</EmptyState>
		);
	}

	return (
		<div className="grid min-w-0 gap-4">
			{required.length > 0 ? (
				<Card className="min-w-0 border border-code-line/25">
					<CardHeader>
						<CardTitle>Always sent</CardTitle>
						<CardDescription>Official notices stay on while you are a member.</CardDescription>
					</CardHeader>
					<CardContent>
					<ItemGroup className="gap-2">
						{required.map((row) => (
							<Item key={row.id} variant="outline" className="min-h-16 gap-3 px-3 py-3">
								<ItemContent className="gap-1">
									<ItemTitle className="whitespace-normal [overflow-wrap:anywhere]">
										<span className="inline-flex items-center gap-1.5"><Lock aria-hidden="true" className="size-3.5 text-code-muted" />{row.name}</span>
									</ItemTitle>
									<ItemDescription>{row.description || "Official notices for members."}</ItemDescription>
								</ItemContent>
								<ItemActions>
									<Badge tone="neutral" appearance="minimal">Required</Badge>
									<Switch checked disabled aria-label={`${row.name} is required`} />
								</ItemActions>
							</Item>
						))}
					</ItemGroup>
					</CardContent>
				</Card>
			) : null}
			{optional.length > 0 ? (
				<Card className="min-w-0 border border-code-line/25">
					<CardHeader>
						<CardTitle>Your choice</CardTitle>
					</CardHeader>
					<CardContent>
					<ItemGroup className="gap-2">
						{optional.map((row) => (
							<Item key={row.id} variant="outline" className="min-h-16 gap-3 px-3 py-3">
								<ItemContent className="gap-1">
									<ItemTitle className="whitespace-normal [overflow-wrap:anywhere]">{row.name}</ItemTitle>
									{row.description ? <ItemDescription>{row.description}</ItemDescription> : null}
								</ItemContent>
								<ItemActions>
									<Switch checked={!row.optedOut} onCheckedChange={(on) => toggle(row, !on)} aria-label={row.name} />
								</ItemActions>
							</Item>
						))}
					</ItemGroup>
					</CardContent>
				</Card>
			) : null}
		</div>
	);
}
