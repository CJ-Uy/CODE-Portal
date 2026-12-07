"use client";

import { useState } from "react";
import { Badge } from "@/components/codeponents/badge";
import { Button } from "@/components/codeponents/button";
import { Card, CardContent } from "@/components/codeponents/card";
import { EmptyState, EmptyStateDescription } from "@/components/codeponents/empty-state";
import { Field, FieldLabel } from "@/components/codeponents/field";
import { Item, ItemActions, ItemContent } from "@/components/codeponents/item";
import { NativeSelect } from "@/components/codeponents/native-select";
import type { MyHistoryRecord } from "@/db/repositories/retention";
import { toLocalDate } from "@/lib/date-slots";
import { formatPoints } from "@/lib/points";
import { sourceLabel } from "@/lib/retention-categories";
import { cn } from "@/lib/utils";

const FIRST_ROWS = 5;

/** What the row adds beyond its title and source: nothing for a plain check-in, a short note for a split one. */
function recordDetail(record: MyHistoryRecord): string {
	if (record.source === "feedback_share") return "";
	if (!record.eventTitle) return "";
	const attended = `Attended ${record.eventTitle}`;
	if (record.reason === attended) return "";
	if (record.reason.startsWith(`${attended} (75%`)) return "75% at check-in";
	return record.reason;
}

function displayDate(date: string): string {
	return new Date(`${date}T00:00:00+08:00`).toLocaleDateString("en-US", { month: "short", day: "numeric", year: "numeric", timeZone: "Asia/Manila" });
}

/** Every record behind the numbers, newest first, filterable by point type. Part types read "Retention", the rest "Not counted". */
export function RetentionActivity({ records, partIds }: { records: MyHistoryRecord[]; partIds: string[] }) {
	const [typeId, setTypeId] = useState("all");
	const [showAll, setShowAll] = useState(false);
	const types = Array.from(new Map(records.map((record) => [record.pointTypeId, record.pointTypeLabel])), ([id, label]) => ({ id, label })).sort((a, b) =>
		a.label.localeCompare(b.label),
	);
	const visible = records.filter((record) => typeId === "all" || record.pointTypeId === typeId);
	const parts = new Set(partIds);
	const shown = showAll ? visible : visible.slice(0, FIRST_ROWS);
	return (
		<section aria-labelledby="activity-history" className="grid min-w-0 gap-3">
			<div className="flex min-w-0 flex-wrap items-end justify-between gap-3">
				<div className="min-w-0">
					<h2 id="activity-history" className="font-sans font-semibold text-2xl">
						Activity history
					</h2>
					<p className="text-sm text-code-muted">Newest first.</p>
				</div>
				<Field className="w-full min-w-0 sm:w-64">
					<FieldLabel htmlFor="retention-point-type">Point type</FieldLabel>
					<NativeSelect id="retention-point-type" value={typeId} onChange={(event) => setTypeId(event.target.value)}>
						<option value="all">All point types</option>
						{types.map((type) => (
							<option key={type.id} value={type.id}>
								{type.label}
							</option>
						))}
					</NativeSelect>
				</Field>
			</div>
			{visible.length === 0 ? (
				<EmptyState className="min-h-0 rounded-lg border border-dashed border-code-line/45 px-4 py-6">
					<EmptyStateDescription className="max-w-2xl">No records yet. Checking in at an event or a manual entry from an officer will show up here.</EmptyStateDescription>
				</EmptyState>
			) : (
				<Card className="overflow-hidden border border-code-line/25 shadow-none">
					<CardContent className="p-0">
						<ul className="grid min-w-0 divide-y divide-code-line/25">
							{shown.map((record) => {
								const counts = parts.has(record.pointTypeId);
								return (
									<li key={record.id}>
										<Item size="sm" className="grid min-h-0 min-w-0 grid-cols-[minmax(0,1fr)_auto] items-start gap-x-4 gap-y-1 rounded-none px-4 py-3 sm:grid-cols-[7rem_minmax(0,1fr)_auto]">
											<time dateTime={record.recordedAt.toISOString()} className="col-span-2 text-xs text-code-muted sm:col-span-1 sm:pt-0.5">
												{displayDate(toLocalDate(record.recordedAt))}
											</time>
											<ItemContent className="min-w-0">
												<p className="min-w-0 font-medium text-code-ink [overflow-wrap:anywhere]">{record.eventTitle || record.reason}</p>
												<p className="mt-0.5 flex min-w-0 flex-wrap items-center gap-x-2 gap-y-1 text-xs text-code-muted">
													<Badge
														tone={counts ? "info" : "neutral"}
														appearance={counts ? "tinted" : "minimal"}
														className={cn(
															"min-h-0 shrink-0 rounded-sm px-1.5 py-0.5 font-medium",
															counts ? "text-code-ink" : "border border-dashed border-code-line/60",
														)}
													>
														{record.pointTypeLabel}
														{counts ? "" : ", not counted"}
													</Badge>
													<span className="[overflow-wrap:anywhere]">
														{sourceLabel(record.source)}
														{recordDetail(record) ? ` · ${recordDetail(record)}` : ""}
													</span>
												</p>
											</ItemContent>
											<ItemActions className="col-start-2 row-start-2 ml-0 justify-self-end sm:col-start-auto sm:row-start-auto">
												<p className="text-right font-semibold tabular-nums text-code-ink">
													{record.points === null ? (
														<span className="text-xs font-normal text-code-muted">No points</span>
													) : (
														`${record.points > 0 ? "+" : ""}${formatPoints(record.points)}`
													)}
												</p>
											</ItemActions>
										</Item>
									</li>
								);
							})}
						</ul>
					</CardContent>
				</Card>
			)}
			<div className="flex min-w-0 flex-wrap items-center justify-between gap-x-4 gap-y-2">
				{visible.length > FIRST_ROWS ? (
					<Button
						type="button"
						variant="link"
						size="sm"
						onClick={() => setShowAll((value) => !value)}
						className="min-h-11 h-auto px-0 text-code-accent"
					>
						{showAll ? "Show fewer" : `Show all ${visible.length}`}
					</Button>
				) : (
					<span />
				)}
				<p className="text-xs text-code-muted">Something missing? An officer can add it.</p>
			</div>
		</section>
	);
}
