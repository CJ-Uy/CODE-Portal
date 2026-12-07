"use client";

import { useState } from "react";
import { ArrowDown, ArrowUp, GripVertical, Lock, Plus, Save, Trash2 } from "lucide-react";
import { Badge } from "@/components/codeponents/badge";
import { Button } from "@/components/codeponents/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/codeponents/card";
import { EmptyState, EmptyStateDescription, EmptyStateIcon, EmptyStateTitle } from "@/components/codeponents/empty-state";
import { Field, FieldDescription, FieldLabel, FieldLegend, FieldSet } from "@/components/codeponents/field";
import { Input } from "@/components/codeponents/input";
import type { PointTypeRow } from "@/db/repositories/pointTypes";
import type { PointMilestone } from "@/lib/point-milestones";
import { cn } from "@/lib/utils";
import { savePointTypesAction, upsertPointTypeAction } from "./actions";

function move<T>(items: T[], from: number, to: number): T[] {
	const next = [...items];
	const [item] = next.splice(from, 1);
	if (item) next.splice(to, 0, item);
	return next;
}

type MilestoneDraft = Omit<PointMilestone, "points"> & { id: string; points: string };

function milestoneDrafts(milestones: PointMilestone[]): MilestoneDraft[] {
	return milestones.map((milestone, index) => ({ ...milestone, id: `saved-${index}`, points: String(milestone.points) }));
}

function MilestoneEditor({
	milestones,
	onChange,
	formId,
}: {
	milestones: MilestoneDraft[];
	onChange: (milestones: MilestoneDraft[]) => void;
	formId?: string;
}) {
	function update(id: string, patch: Partial<MilestoneDraft>) {
		onChange(milestones.map((milestone) => (milestone.id === id ? { ...milestone, ...patch } : milestone)));
	}

	return (
		<FieldSet className="gap-3">
			<FieldLegend className="sr-only">Milestones</FieldLegend>
			<div className="flex flex-wrap items-center justify-between gap-2">
				<div>
					<p className="font-medium">Milestones</p>
					<p className="text-xs text-muted-foreground">Members see these targets on their Retention page.</p>
				</div>
				<Button
					type="button"
					variant="outline"
					size="sm"
					disabled={milestones.length >= 20}
					onClick={() =>
						onChange([
							...milestones,
							{ id: crypto.randomUUID(), points: "", title: "", description: "" },
						])
					}
				>
					<Plus />
					Add new milestone
				</Button>
			</div>
			<input
				type="hidden"
				name="milestones"
				form={formId}
				value={JSON.stringify(milestones.map(({ points, title, description }) => ({ points, title, description })))}
			/>
			{milestones.length === 0 ? (
				<EmptyState className="min-h-32 rounded-lg border border-dashed py-5"><EmptyStateIcon><Plus /></EmptyStateIcon><EmptyStateTitle>No milestones yet</EmptyStateTitle><EmptyStateDescription>Add a target members can work toward.</EmptyStateDescription></EmptyState>
			) : (
				<div className="divide-y divide-border/60">
					{milestones.map((milestone, index) => (
						<div key={milestone.id} className="grid gap-3 py-4 first:pt-0 last:pb-0">
							<div className="flex items-center justify-between gap-3">
								<p className="text-sm font-medium">Milestone {index + 1}</p>
								<Button
									type="button"
									variant="ghost"
									size="icon"
									onClick={() => onChange(milestones.filter((item) => item.id !== milestone.id))}
									aria-label={`Remove milestone ${index + 1}`}
									title="Remove milestone"
								>
									<Trash2 />
								</Button>
							</div>
							<div className="grid gap-3 sm:grid-cols-[9rem_minmax(0,1fr)]">
								<Field>
									<FieldLabel htmlFor={`milestone-${milestone.id}-points`}>Points</FieldLabel>
									<Input
										id={`milestone-${milestone.id}-points`}
										type="number"
										inputMode="numeric"
										min={1}
										max={1_000_000}
										required
										form={formId}
										value={milestone.points}
										onChange={(event) => update(milestone.id, { points: event.target.value })}
										placeholder="10"
									/>
								</Field>
								<Field>
									<FieldLabel htmlFor={`milestone-${milestone.id}-title`}>Title</FieldLabel>
									<Input
										id={`milestone-${milestone.id}-title`}
										required
										form={formId}
										maxLength={120}
										value={milestone.title}
										onChange={(event) => update(milestone.id, { title: event.target.value })}
										placeholder="Qualified for automatic renewal"
									/>
								</Field>
							</div>
							<Field>
								<FieldLabel htmlFor={`milestone-${milestone.id}-description`}>Description</FieldLabel>
								<Input
									id={`milestone-${milestone.id}-description`}
									form={formId}
									maxLength={240}
									value={milestone.description}
									onChange={(event) => update(milestone.id, { description: event.target.value })}
									placeholder="Explain what this milestone unlocks."
								/>
							</Field>
						</div>
					))}
				</div>
			)}
		</FieldSet>
	);
}

function AddPointType({ position }: { position: number }) {
	const [milestones, setMilestones] = useState<MilestoneDraft[]>([]);
	return (
		<Card>
			<CardHeader>
				<CardTitle>Add point type</CardTitle>
				<CardDescription>Create a reusable point category for event awards and member totals.</CardDescription>
			</CardHeader>
			<CardContent>
				<form action={upsertPointTypeAction} className="grid gap-4">
					<input type="hidden" name="id" value="" />
					<div className="grid gap-4 sm:grid-cols-2">
						<Field><FieldLabel htmlFor="new-point-type-key">Key</FieldLabel><Input id="new-point-type-key" name="key" required maxLength={40} pattern="[a-z0-9_]+" placeholder="project_lead" /><FieldDescription>Lowercase letters, numbers, and underscores.</FieldDescription></Field>
						<Field><FieldLabel htmlFor="new-point-type-label">Label</FieldLabel><Input id="new-point-type-label" name="label" required maxLength={60} placeholder="Project Lead" /></Field>
					</div>
					<MilestoneEditor milestones={milestones} onChange={setMilestones} />
					<label className="flex items-start gap-3 border-t border-border/60 py-3 text-sm">
						<input type="checkbox" name="active" defaultChecked className="mt-0.5 size-4 accent-primary" />
						<span>
							<span className="block font-medium">Available for awards</span>
							<span className="text-muted-foreground">Show this type when admins assign event points.</span>
						</span>
					</label>
					<input type="hidden" name="position" value={position} />
					<div>
						<Button type="submit">
							<Plus />
							Add point type
						</Button>
					</div>
				</form>
			</CardContent>
		</Card>
	);
}

function PointTypeEditor({
	row,
	index,
	count,
	formId,
	dragging,
	onDragStart,
	onDragOver,
	onDragEnd,
	onMove,
}: {
	row: PointTypeRow;
	index: number;
	count: number;
	formId: string;
	dragging: boolean;
	onDragStart: () => void;
	onDragOver: () => void;
	onDragEnd: () => void;
	onMove: (to: number) => void;
}) {
	const [milestones, setMilestones] = useState(() => milestoneDrafts(row.milestones ?? []));
	return (
		<li
			onDragOver={(event) => {
				event.preventDefault();
				onDragOver();
			}}
			onDrop={onDragEnd}
			className={cn(
				"grid gap-4 py-5 transition-colors first:pt-0 last:pb-0",
				dragging && "bg-muted/30",
			)}
		>
			<input type="hidden" name="ids" value={row.id} form={formId} />
			<input type="hidden" name="keys" value={row.key} form={formId} />
			<div className="flex min-w-0 items-center gap-3">
				<button
					type="button"
					draggable
					onDragStart={onDragStart}
					onDragEnd={onDragEnd}
					onKeyDown={(event) => {
						if (event.key === "ArrowUp" && index > 0) {
							event.preventDefault();
							onMove(index - 1);
						}
						if (event.key === "ArrowDown" && index < count - 1) {
							event.preventDefault();
							onMove(index + 1);
						}
					}}
					className="flex cursor-grab items-center gap-1 text-muted-foreground active:cursor-grabbing"
					aria-label={`Drag ${row.label} to reorder`}
					title="Drag to reorder"
				>
					<GripVertical className="size-5" />
					<span className="w-5 text-center text-sm tabular-nums">{index + 1}</span>
				</button>
				<div className="min-w-0 flex-1">
					<p className="truncate font-medium">{row.label}</p>
					<div className="mt-1 flex flex-wrap items-center gap-x-3 gap-y-1">
						<Badge className="max-w-full break-all">
							{row.key}
						</Badge>
						<Badge tone={row.active ? "positive" : "neutral"} dot>{row.active ? "Available" : "Inactive"}</Badge>
						{/* Set by migration, not here: which types are retention parts is OSG's rule, not an officer's setting. */}
						<Badge tone={row.retentionPeriod ? "info" : "neutral"}>
							{row.retentionPeriod === "year" ? "Retention: each year" : row.retentionPeriod === "semester" ? "Retention: each semester" : "Not counted for retention"}
						</Badge>
					</div>
				</div>
				<div className="flex shrink-0">
					<Button
						type="button"
						size="icon"
						variant="ghost"
						disabled={index === 0}
						onClick={() => onMove(index - 1)}
						aria-label={`Move ${row.label} up`}
						title="Move up"
					>
						<ArrowUp />
					</Button>
					<Button
						type="button"
						size="icon"
						variant="ghost"
						disabled={index === count - 1}
						onClick={() => onMove(index + 1)}
						aria-label={`Move ${row.label} down`}
						title="Move down"
					>
						<ArrowDown />
					</Button>
				</div>
			</div>

			<Field><FieldLabel htmlFor={`point-type-${row.id}-label`}>Label</FieldLabel><Input id={`point-type-${row.id}-label`} name="labels" form={formId} required maxLength={60} defaultValue={row.label} /></Field>

			<MilestoneEditor milestones={milestones} onChange={setMilestones} formId={formId} />

			<label className="flex items-start gap-3 border-t border-border/60 py-3 text-sm">
				{row.retentionPeriod ? (
					<>
						<input type="hidden" name="activeIds" value={row.id} form={formId} />
						<span
							className="inline-flex items-center gap-1.5 text-xs text-muted-foreground"
							title="Retention parts cannot be retired: their events could no longer award them."
						>
							<Lock className="size-3.5" aria-hidden />
							Always active
						</span>
					</>
				) : (
					<input
						type="checkbox"
						name="activeIds"
						value={row.id}
						form={formId}
						defaultChecked={row.active}
						className="mt-0.5 size-4 accent-primary"
					/>
				)}
				<span>
					<span className="block font-medium">Available for awards</span>
					<span className="text-muted-foreground">Show this type when admins assign event points.</span>
				</span>
			</label>
		</li>
	);
}

export function PointTypesManager({ rows }: { rows: PointTypeRow[] }) {
	const [items, setItems] = useState(rows);
	const [draggingId, setDraggingId] = useState<string | null>(null);
	const saveFormId = "point-types-save-form";

	function moveTo(id: string, to: number) {
		const from = items.findIndex((item) => item.id === id);
		if (from >= 0 && to >= 0 && to < items.length) setItems((current) => move(current, from, to));
	}

	function dragOver(id: string) {
		if (!draggingId || draggingId === id) return;
		const to = items.findIndex((item) => item.id === id);
		moveTo(draggingId, to);
	}

	const nextPosition = Math.min(999, Math.max(-1, ...items.map((item) => item.position)) + 1);

	return (
		<div className="grid gap-6">
			<Card>
				<CardHeader>
					<div className="flex flex-col gap-4 sm:flex-row sm:items-start sm:justify-between">
						<div className="grid gap-1.5">
							<CardTitle>Point types</CardTitle>
							<CardDescription>Drag types into order, edit their rules, then save all changes once.</CardDescription>
						</div>
						<Button type="submit" form={saveFormId} disabled={items.length === 0}>
							<Save />
							Save changes
						</Button>
					</div>
				</CardHeader>
				<CardContent>
					<form id={saveFormId} action={savePointTypesAction} />
					{items.length === 0 ? (
					<EmptyState className="min-h-36 rounded-lg border border-dashed"><EmptyStateIcon><Plus /></EmptyStateIcon><EmptyStateTitle>No point types yet</EmptyStateTitle><EmptyStateDescription>Add the first one below.</EmptyStateDescription></EmptyState>
					) : (
						<ol className="divide-y divide-border/60">
							{items.map((row, index) => (
								<PointTypeEditor
									key={row.id}
									row={row}
									index={index}
									count={items.length}
									formId={saveFormId}
									dragging={draggingId === row.id}
									onDragStart={() => setDraggingId(row.id)}
									onDragOver={() => dragOver(row.id)}
									onDragEnd={() => setDraggingId(null)}
									onMove={(to) => moveTo(row.id, to)}
								/>
							))}
						</ol>
					)}
				</CardContent>
			</Card>

			<AddPointType position={nextPosition} />
		</div>
	);
}
