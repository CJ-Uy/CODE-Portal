import Form from "next/form";
import Link from "next/link";
import { Search } from "lucide-react";
import { notFound } from "next/navigation";
import { z } from "zod";
import { Button } from "@/components/codeponents/button";
import { Card, CardContent } from "@/components/codeponents/card";
import { Field, FieldLabel } from "@/components/codeponents/field";
import { Input } from "@/components/codeponents/input";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/codeponents/table";
import { getRepositories } from "@/db";
import { sourceLabel } from "@/lib/retention-categories";
import { requireActor } from "@/server/auth/actor";
import { can } from "@/server/auth/permissions";
import { loadRetentionPickers } from "../retention/data";
import { firstParams, formatDateTime, PAGE_SIZE, Pager, sectionTitle, TermSelector, type SearchParams } from "../shared";

export const dynamic = "force-dynamic";

const listQuerySchema = z.object({
	termId: z.string().max(60).optional(),
	q: z.string().trim().max(100).optional(),
	page: z.coerce.number().int().min(1).max(10_000).catch(1),
});

export default async function LedgerAdminPage({ searchParams }: { searchParams: Promise<SearchParams> }) {
	const actor = await requireActor();
	if (!can(actor, "retention:record")) notFound();
	const params = listQuerySchema.parse(firstParams(await searchParams));
	const pickers = await loadRetentionPickers(actor);
	const now = new Date();
	const selectedTerm =
		pickers.terms.find((term) => term.id === params.termId) ??
		pickers.terms.find((term) => term.startsAt <= now && term.endsAt >= now) ??
		pickers.terms[0];
	const repositories = await getRepositories();
	const rows = selectedTerm
		? await repositories.retention.listForTerm(actor, selectedTerm.id, {
				q: params.q,
				limit: PAGE_SIZE,
				offset: (params.page - 1) * PAGE_SIZE,
			})
		: [];
	const urlParams = new URLSearchParams();
	if (selectedTerm) urlParams.set("termId", selectedTerm.id);
	if (params.q) urlParams.set("q", params.q);
	urlParams.set("page", String(params.page));

	return (
		<div className="grid gap-5">
			<header className="border-b border-border pb-5">
				<h1 className="font-serif text-code-page font-normal leading-tight tracking-normal text-code-ink">Ledger</h1>
				<p className="mt-1 max-w-2xl text-sm leading-6 text-muted-foreground sm:text-base">Where every point came from.</p>
			</header>

			<div className="flex flex-wrap items-end gap-3">
				{selectedTerm ? <TermSelector terms={pickers.terms} selectedTermId={selectedTerm.id} hidden={{ q: params.q }} /> : null}
				<Form action="" className="flex flex-wrap items-end gap-2">
					<input type="hidden" name="termId" value={selectedTerm?.id ?? ""} />
					<Field className="min-w-56 gap-1">
						<FieldLabel htmlFor="ledger-search">Search</FieldLabel>
						<Input id="ledger-search" name="q" defaultValue={params.q ?? ""} />
					</Field>
					<Button type="submit" variant="secondary"><Search className="size-4" />Find</Button>
					{params.q ? <Button asChild variant="ghost"><Link href={`/portal/admin/data/ledger?termId=${selectedTerm?.id ?? ""}`}>Clear</Link></Button> : null}
				</Form>
			</div>

			<section className="grid gap-3">
				{sectionTitle("Point records")}
				<Card>
					<CardContent className="p-0">
					<Table aria-label="Point records" className="min-w-[860px] text-left">
						<TableHeader>
							<TableRow>
								<TableHead>Recorded</TableHead>
								<TableHead>Member</TableHead>
								<TableHead>Point type</TableHead>
								<TableHead>Source</TableHead>
								<TableHead>Reason</TableHead>
								<TableHead className="text-right">Points</TableHead>
							</TableRow>
						</TableHeader>
						<TableBody>
								{rows.length === 0 ? (
								<TableRow><TableCell className="text-muted-foreground" colSpan={6}>{params.q ? "No records match that search. Clear the search to see the ledger." : "No point records yet. Add a manual record or scan attendance to populate the ledger."}</TableCell></TableRow>
								) : rows.map((row) => (
								<TableRow key={row.recordId}>
									<TableCell className="tabular-nums text-muted-foreground">{formatDateTime(row.recordedAt)}</TableCell>
									<TableCell className="min-w-0"><Link href={`/portal/admin/members/${row.memberId}?termId=${selectedTerm?.id ?? ""}`} className="break-all font-medium text-primary underline-offset-4 hover:underline">{row.memberName ?? "Member"}</Link></TableCell>
									<TableCell className="min-w-0 break-all">{row.pointTypeLabel}</TableCell>
									<TableCell>{sourceLabel(row.source)}</TableCell>
									<TableCell className="min-w-0 break-all">{row.eventTitle ?? row.reason}</TableCell>
									<TableCell className="text-right tabular-nums">{row.points ?? 0}</TableCell>
								</TableRow>
								))}
						</TableBody>
					</Table>
					</CardContent>
				</Card>
				<Pager basePath="/portal/admin/data/ledger" params={urlParams} page={params.page} hasNext={rows.length === PAGE_SIZE} />
			</section>
		</div>
	);
}
