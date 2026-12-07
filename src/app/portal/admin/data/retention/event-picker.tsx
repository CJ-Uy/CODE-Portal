"use client";

import { Check, Search } from "lucide-react";
import { useMemo, useState } from "react";
import { Button } from "@/components/codeponents/button";
import { EmptyState, EmptyStateDescription, EmptyStateIcon, EmptyStateTitle } from "@/components/codeponents/empty-state";
import { ListToolbar } from "@/components/codeponents/list-toolbar";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/codeponents/table";

export type EventOption = { id: string; label: string; detail?: string };

export function EventPicker({ events }: { events: EventOption[] }) {
	const [query, setQuery] = useState("");
	const [selectedId, setSelectedId] = useState("");
	const selected = events.find((event) => event.id === selectedId);
	const filtered = useMemo(() => {
		const needle = query.trim().toLowerCase();
		if (!needle) return events;
		return events.filter((event) => `${event.label} ${event.detail ?? ""}`.toLowerCase().includes(needle));
	}, [events, query]);

	return (
		<div className="grid gap-3">
			<input type="hidden" name="eventId" value={selectedId} />
			<div className="flex items-center justify-between gap-3 rounded-lg bg-secondary/50 px-3 py-2 text-sm">
				<span className="min-w-0 truncate text-muted-foreground">
					{selected ? <strong className="text-foreground">{selected.label}</strong> : "No event linked"}
				</span>
				{selected ? (
					<Button type="button" variant="ghost" size="sm" onClick={() => setSelectedId("")}>
						Clear
					</Button>
				) : null}
			</div>
			<ListToolbar aria-label="Search events" search={{ value: query, onValueChange: setQuery, label: "Search events", placeholder: "Search by event, date, or place" }} />
			<div className="max-h-64 overflow-y-auto rounded-lg border border-border">
				<Table>
					<TableHeader className="sticky top-0 z-10 bg-background">
						<TableRow>
							<TableHead>Event</TableHead>
							<TableHead className="w-24 text-right">Choose</TableHead>
						</TableRow>
					</TableHeader>
					<TableBody>
						{filtered.map((event) => {
							const active = selectedId === event.id;
							return (
								<TableRow key={event.id} className={active ? "bg-secondary/60" : undefined}>
									<TableCell>
										<p className="font-medium">{event.label}</p>
										{event.detail ? <p className="text-xs text-muted-foreground">{event.detail}</p> : null}
									</TableCell>
									<TableCell className="text-right">
										<Button
											type="button"
											size="sm"
											variant={active ? "secondary" : "outline"}
											aria-pressed={active}
											onClick={() => setSelectedId(event.id)}
										>
											{active ? <Check className="size-4" /> : null}
											{active ? "Selected" : "Select"}
										</Button>
									</TableCell>
								</TableRow>
							);
						})}
						{filtered.length === 0 ? (
							<TableRow>
								<TableCell colSpan={2} className="p-0">
									<EmptyState className="min-h-40"><EmptyStateIcon><Search /></EmptyStateIcon><EmptyStateTitle>No matching events</EmptyStateTitle><EmptyStateDescription>Try another event, date, or place.</EmptyStateDescription></EmptyState>
								</TableCell>
							</TableRow>
						) : null}
					</TableBody>
				</Table>
			</div>
		</div>
	);
}
