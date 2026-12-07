import { redirect } from "next/navigation";
import { Plus, Save, Trash2 } from "lucide-react";
import { AdminIntro } from "@/components/portal/admin-intro";
import { getRepositories } from "@/db";
import { Button } from "@/components/codeponents/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/codeponents/card";
import { EmptyState, EmptyStateDescription, EmptyStateIcon, EmptyStateTitle } from "@/components/codeponents/empty-state";
import { Field, FieldGroup, FieldLabel } from "@/components/codeponents/field";
import { Input } from "@/components/codeponents/input";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/codeponents/table";
import { requireActor } from "@/server/auth/actor";
import { can } from "@/server/auth/permissions";
import { createQuickLinkAction, deleteQuickLinkAction, updateQuickLinkAction } from "./actions";

export const dynamic = "force-dynamic";

export default async function QuickLinksAdminPage() {
	const actor = await requireActor();
	if (!can(actor, "nav:configure")) redirect("/portal/admin");
	const repositories = await getRepositories();
	// quick links has no shared-dev internal proxy yet; degrade to an empty list instead of crashing.
	const links = await repositories.quickLinks.list(actor).catch(() => []);

	return (
		<div className="grid gap-6">
			<AdminIntro title="Dashboard shortcuts" whoFor="Choose the resources shown in the member dashboard" />
			<Card>
				<CardHeader>
					<CardTitle>Add a quick link</CardTitle>
					<CardDescription>Resources shown in the dashboard Quick Links widget.</CardDescription>
				</CardHeader>
				<CardContent>
					<form action={createQuickLinkAction} className="grid gap-4">
						<FieldGroup className="grid gap-4 sm:grid-cols-4">
							<Field><FieldLabel htmlFor="quick-link-label">Label</FieldLabel><Input id="quick-link-label" name="label" placeholder="Label" required /></Field>
							<Field className="sm:col-span-2"><FieldLabel htmlFor="quick-link-url">URL</FieldLabel><Input id="quick-link-url" name="url" type="url" placeholder="https://" required /></Field>
							<Field><FieldLabel htmlFor="quick-link-position">Position</FieldLabel><Input id="quick-link-position" name="position" type="number" defaultValue={0} min={0} required /></Field>
						</FieldGroup>
						<Button type="submit" className="w-fit sm:col-span-4">
							<Plus />
							Add link
						</Button>
					</form>
				</CardContent>
			</Card>

			<Card>
				<CardHeader>
					<CardTitle>Current links ({links.length})</CardTitle>
				</CardHeader>
				<CardContent>
					<Table>
						<TableHeader>
							<TableRow>
								<TableHead>Position</TableHead>
								<TableHead>Label</TableHead>
								<TableHead>URL</TableHead>
								<TableHead className="text-right">Actions</TableHead>
							</TableRow>
						</TableHeader>
						<TableBody>
							{links.length === 0 ? <TableRow><TableCell colSpan={4} className="p-0"><EmptyState className="min-h-36"><EmptyStateIcon><Plus /></EmptyStateIcon><EmptyStateTitle>No quick links</EmptyStateTitle><EmptyStateDescription>Add the first dashboard shortcut above.</EmptyStateDescription></EmptyState></TableCell></TableRow> : null}
							{links.map((link) => (
								<TableRow key={link.id}>
									<TableCell>
										<form action={updateQuickLinkAction} className="flex items-center gap-1">
											<input type="hidden" name="id" value={link.id} />
											<input type="hidden" name="label" value={link.label} />
											<input type="hidden" name="url" value={link.url} />
											<Input name="position" type="number" defaultValue={link.position} className="w-20" min={0} aria-label={`Position for ${link.label}`} />
											<Button type="submit" size="sm" variant="outline">
												<Save />
												Save
											</Button>
										</form>
									</TableCell>
									<TableCell>{link.label}</TableCell>
									<TableCell className="max-w-xs truncate">{link.url}</TableCell>
									<TableCell className="text-right">
										<form action={deleteQuickLinkAction}>
											<input type="hidden" name="id" value={link.id} />
											<Button type="submit" size="sm" variant="outline">
												<Trash2 />
												Remove
											</Button>
										</form>
									</TableCell>
								</TableRow>
							))}
						</TableBody>
					</Table>
				</CardContent>
			</Card>
		</div>
	);
}
