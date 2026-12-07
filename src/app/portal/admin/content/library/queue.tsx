"use client";

import { useState } from "react";
import Link from "next/link";
import { Badge } from "@/components/codeponents/badge";
import { Button } from "@/components/codeponents/button";
import { Item, ItemContent, ItemDescription, ItemTitle } from "@/components/codeponents/item";
import { approveItemAction, closeReportAction, dismissReportAction, restoreItemAction, restoreListFromQueueAction, sendBackItemAction, takeDownReportAction } from "./actions";
import { ReasonForm } from "./reason-form";
import type { ItemRow, ListRow, ReportRow } from "./rows";
import { RowError, useRun } from "./use-run";

/** Every control here is checked again on the server; the row only decides what is worth offering. */

function Reason({ text }: { text: string | null }) {
	return text ? (
		<p className="min-w-0 rounded-md bg-secondary/60 px-3 py-2 text-sm [overflow-wrap:anywhere]">
			<span className="font-medium">Reason:</span> {text}
		</p>
	) : null;
}

function ItemSummary({ item, date }: { item: ItemRow; date: string }) {
	return (
		<ItemContent className="gap-1">
			<div className="flex min-w-0 flex-wrap items-center gap-2">
				<ItemTitle className="min-w-0 overflow-visible text-clip whitespace-normal [overflow-wrap:anywhere]"><Link href={`/portal/library/${item.id}`} className="hover:underline">
					{item.title}
				</Link></ItemTitle>
				{item.clientData ? <Badge tone="warning" dot>Includes client data</Badge> : null}
			</div>
			<ItemDescription className="min-w-0 [overflow-wrap:anywhere]">{item.meta}</ItemDescription>
			<p className="text-xs text-muted-foreground">
				{date} {item.when}
			</p>
		</ItemContent>
	);
}

export function PendingItemRow({ item }: { item: ItemRow }) {
	const { pending, error, run } = useRun();
	const [asking, setAsking] = useState(false);
	return (
		<li><Item variant="outline" className="items-start flex-col"><ItemSummary item={item} date="Submitted" />
			<div className="flex flex-wrap gap-2">
				<Button type="button" disabled={pending} onClick={() => run(() => approveItemAction({ itemId: item.id }), "Approved. It is live.")}>
					Approve
				</Button>
				{item.hasOwner ? (
					<Button type="button" variant={asking ? "default" : "outline"} disabled={pending} onClick={() => setAsking(!asking)}>
						Send back
					</Button>
				) : null}
			</div>
			{asking ? (
				<ReasonForm
					label="Why? The owner will read this."
					confirmLabel="Confirm: send back"
					pending={pending}
					onCancel={() => setAsking(false)}
					onConfirm={(reason) => run(() => sendBackItemAction({ itemId: item.id, reason }), "Sent back to its owner.", () => setAsking(false))}
				/>
			) : null}
			<RowError message={error} />
		</Item></li>
	);
}

export function ReportCard({ report }: { report: ReportRow }) {
	const { pending, error, run } = useRun();
	const [asking, setAsking] = useState(false);
	return (
		<li><Item variant="outline" className="items-start flex-col gap-3">
			<div className="grid min-w-0 gap-1">
				<div className="flex min-w-0 flex-wrap items-center gap-2">
					<Badge tone="neutral">{report.targetKind}</Badge>
					<Badge tone="neutral">{report.reason}</Badge>
				</div>
				<ItemTitle className="min-w-0 overflow-visible text-clip whitespace-normal [overflow-wrap:anywhere]"><Link href={report.href} className="hover:underline">
					{report.targetTitle}
				</Link></ItemTitle>
				{report.details ? <p className="min-w-0 text-sm [overflow-wrap:anywhere]">{report.details}</p> : null}
				<p className="text-xs text-muted-foreground">Reported {report.when}</p>
			</div>
			<div className="flex flex-wrap gap-2">
				<Button
					type="button"
					variant="outline"
					disabled={pending}
					onClick={() => run(() => dismissReportAction({ reportId: report.id }), report.live ? "Report dismissed. It stays up." : "Report dismissed.")}
				>
					Dismiss
				</Button>
				{report.live ? (
					<Button type="button" variant={asking ? "default" : "outline"} disabled={pending} onClick={() => setAsking(!asking)}>
						Take down
					</Button>
				) : (
					// Already out of view: nothing to take down, so nothing to explain to the owner.
					<Button type="button" disabled={pending} onClick={() => run(() => closeReportAction({ reportId: report.id }), "Report closed.")}>
						Close report
					</Button>
				)}
			</div>
			{!report.live ? <p className="text-sm text-muted-foreground">This {report.targetKind.toLowerCase()} is already out of view, so there is nothing left to take down.</p> : null}
			{report.live && asking ? (
				<ReasonForm
					label="Why? The owner will read this."
					confirmLabel="Confirm: take down"
					pending={pending}
					onCancel={() => setAsking(false)}
					onConfirm={(reason) => run(() => takeDownReportAction({ reportId: report.id, reason }), "Taken down. The report is closed.", () => setAsking(false))}
				/>
			) : null}
			<RowError message={error} />
		</Item></li>
	);
}

export function TakenDownItemRow({ item }: { item: ItemRow }) {
	const { pending, error, run } = useRun();
	return (
		<li><Item variant="outline" className="items-start flex-col"><ItemSummary item={item} date="Last changed" />
			<Reason text={item.reason} />
			<div>
				<Button type="button" disabled={pending} onClick={() => run(() => restoreItemAction({ itemId: item.id }), "Restored. It is live again.")}>
					{pending ? "Restoring..." : "Restore"}
				</Button>
			</div>
			<RowError message={error} />
		</Item></li>
	);
}

export function TakenDownListRow({ list }: { list: ListRow }) {
	const { pending, error, run } = useRun();
	return (
		<li><Item variant="outline" className="items-start flex-col gap-3">
			<div className="grid min-w-0 gap-1">
				<ItemTitle className="min-w-0 overflow-visible text-clip whitespace-normal [overflow-wrap:anywhere]"><Link href={`/portal/library/lists/${list.id}`} className="hover:underline">
					{list.name}
				</Link></ItemTitle>
				<p className="text-xs text-muted-foreground">Taken down {list.when}</p>
			</div>
			<Reason text={list.reason} />
			<div className="flex flex-wrap items-center gap-3">
				<Button type="button" disabled={pending} onClick={() => run(() => restoreListFromQueueAction({ listId: list.id }), "Restored. Its owner can share it again.")}>
					{pending ? "Restoring..." : "Restore"}
				</Button>
				<p className="min-w-0 text-sm text-muted-foreground">It stays unshared until its owner shares it again.</p>
			</div>
			<RowError message={error} />
		</Item></li>
	);
}
