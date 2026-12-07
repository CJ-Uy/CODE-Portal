import Form from "next/form";
import Link from "next/link";
import { Search } from "lucide-react";
import { notFound } from "next/navigation";
import { z } from "zod";
import { Button } from "@/components/codeponents/button";
import { Card } from "@/components/codeponents/card";
import { Field, FieldLabel } from "@/components/codeponents/field";
import { Input } from "@/components/codeponents/input";
import { PageHeader } from "@/components/portal/page-header";
import { getDb } from "@/db/client";
import { createAttendanceReports } from "@/db/repositories/attendance-reports";
import { requireActor } from "@/server/auth/actor";
import { can } from "@/server/auth/permissions";
import { loadRetentionPickers } from "../retention/data";
import { firstParams, PAGE_SIZE, Pager, sectionTitle, TermSelector, type SearchParams } from "../shared";
import { MemberAttendanceTable } from "./member-table";

export const dynamic = "force-dynamic";

const listQuerySchema = z.object({
	termId: z.string().max(60).optional(),
	q: z.string().trim().max(100).optional(),
	page: z.coerce.number().int().min(1).max(10_000).catch(1),
});

export default async function MembersAdminPage({ searchParams }: { searchParams: Promise<SearchParams> }) {
	const actor = await requireActor();
	if (!can(actor, "retention:record")) notFound();
	const params = listQuerySchema.parse(firstParams(await searchParams));
	const pickers = await loadRetentionPickers(actor);
	const now = new Date();
	const selectedTerm =
		pickers.terms.find((term) => term.id === params.termId) ??
		pickers.terms.find((term) => term.startsAt <= now && term.endsAt >= now) ??
		pickers.terms[0];
	const rows = selectedTerm
		? await createAttendanceReports(getDb()).termMemberSummaries(actor, selectedTerm.id, {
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
			<PageHeader title="Members" description="Who is participating, and who is short." />

			<div className="flex flex-wrap items-end gap-3">
				{selectedTerm ? <TermSelector terms={pickers.terms} selectedTermId={selectedTerm.id} hidden={{ q: params.q }} /> : null}
				<Form action="" className="flex flex-wrap items-end gap-2">
					<input type="hidden" name="termId" value={selectedTerm?.id ?? ""} />
					<Field className="min-w-56 gap-1">
						<FieldLabel htmlFor="attendance-member-search">Search</FieldLabel>
						<Input id="attendance-member-search" name="q" defaultValue={params.q ?? ""} />
					</Field>
					<Button type="submit" variant="secondary">
						<Search className="size-4" />
						Find
					</Button>
					{params.q ? <Button asChild variant="ghost"><Link href={`/portal/admin/data/members?termId=${selectedTerm?.id ?? ""}`}>Clear</Link></Button> : null}
				</Form>
			</div>

			<section className="grid gap-3">
				{sectionTitle("Members")}
				<Card className="overflow-hidden">
					<MemberAttendanceTable
						rows={rows}
						termId={selectedTerm?.id ?? ""}
						pointTypes={pickers.pointTypes.map((type) => ({ id: type.id, label: type.label }))}
						emptyMessage={params.q ? "No members match that search. Clear the search to see all members." : "No member attendance or points yet. Record points or scan attendance to populate this list."}
					/>
				</Card>
				<Pager basePath="/portal/admin/data/members" params={urlParams} page={params.page} hasNext={rows.length === PAGE_SIZE} />
			</section>
		</div>
	);
}
