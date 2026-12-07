"use client";

import Link from "next/link";
import { DataTable, type DataTableColumn } from "@/components/codeponents/data-table";
import type { TermMemberSummaryRow } from "@/db/repositories/attendance-reports";
import { formatPoints } from "@/lib/points";

export function MemberAttendanceTable({
	rows,
	termId,
	pointTypes,
	emptyMessage,
}: {
	rows: TermMemberSummaryRow[];
	termId: string;
	pointTypes: { id: string; label: string }[];
	emptyMessage: string;
}) {
	const typeLabels = new Map(pointTypes.map((type) => [type.id, type.label]));
	const totalFor = (row: TermMemberSummaryRow) => Object.values(row.pointsByType).reduce((sum, points) => sum + points, 0);
	const columns: DataTableColumn<TermMemberSummaryRow>[] = [
		{
			id: "member",
			header: "Member",
			sortLabel: "member name",
			sortValue: (row) => row.memberName ?? row.memberEmail,
			cell: (row) => (
				<Link href={`/portal/admin/members/${encodeURIComponent(row.memberId)}?termId=${encodeURIComponent(termId)}`} className="break-all font-medium text-code-accent underline-offset-4 hover:underline">
					{row.memberName ?? "Member"}
				</Link>
			),
		},
		{ id: "attended", header: "Events attended", sortValue: (row) => row.attendedCount, align: "end", cell: (row) => row.attendedCount },
		{ id: "late", header: "Late count", sortValue: (row) => row.lateCount, align: "end", cell: (row) => row.lateCount },
		{
			id: "points-by-type",
			header: "Points by type",
			sortValue: (row) => totalFor(row),
			cell: (row) => {
				const entries = Object.entries(row.pointsByType).filter(([, points]) => points !== 0);
				return entries.length === 0 ? (
					<span className="text-code-muted">No points</span>
				) : (
					<span className="flex min-w-40 flex-wrap gap-x-3 gap-y-1 text-xs">
						{entries.map(([id, points]) => <span key={id} className="break-all tabular-nums">{typeLabels.get(id) ?? id}: {formatPoints(points)}</span>)}
					</span>
				);
			},
		},
		{ id: "total", header: "Total", sortValue: (row) => totalFor(row), align: "end", cell: (row) => <span className="font-semibold tabular-nums">{formatPoints(totalFor(row))}</span> },
	];

	return (
		<DataTable
			aria-label="Member attendance and points"
			columns={columns}
			rows={rows}
			rowKey={(row) => row.memberId}
			emptyMessage={emptyMessage}
			tableClassName="min-w-[760px] text-left"
		/>
	);
}
