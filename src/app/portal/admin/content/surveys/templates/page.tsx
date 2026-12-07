import Link from "next/link";
import { notFound, redirect } from "next/navigation";
import { signInPath } from "@/server/auth/sign-in";
import { ChevronRight, ClipboardList, Plus } from "lucide-react";
import { AdminIntro } from "@/components/portal/admin-intro";
import { Button } from "@/components/codeponents/button";
import { EmptyState, EmptyStateDescription, EmptyStateIcon, EmptyStateTitle } from "@/components/codeponents/empty-state";
import { Item, ItemActions, ItemContent, ItemDescription, ItemGroup, ItemTitle } from "@/components/codeponents/item";
import { getRepositories } from "@/db";
import { formatEstimate } from "@/lib/feedback/editor-input";
import { estimateSeconds } from "@/lib/feedback/stats";
import { getActor } from "@/server/auth/actor";
import { can } from "@/server/auth/permissions";
import { isFeatureEnabled } from "@/server/features";

export const dynamic = "force-dynamic";

export default async function FeedbackTemplatesPage() {
	if (!isFeatureEnabled("surveys")) notFound();

	const actor = await getActor();
	if (!actor) redirect(await signInPath());
	if (!can(actor, "survey:configure")) redirect("/portal");

	const repositories = await getRepositories();
	// surveys has no shared-dev internal proxy yet; degrade to an empty list instead of crashing.
	const templates = await repositories.surveys.listTemplates(actor).catch(() => []);

	return (
		<div className="grid gap-6">
			<AdminIntro
				title="Feedback templates"
				whoFor="The question sets admins start from when they ask for event feedback"
				effect="Editing a template never changes forms already made from it"
			/>
			<div>
				<Button asChild variant="outline">
					<Link href="/portal/admin/content/surveys/templates/new">
						<Plus />
						New template
					</Link>
				</Button>
			</div>
			{templates.length === 0 ? (
				<EmptyState className="rounded-xl border border-dashed">
					<EmptyStateIcon><ClipboardList /></EmptyStateIcon>
					<EmptyStateTitle>No templates yet</EmptyStateTitle>
					<EmptyStateDescription>Create a template to reuse question sets for future event feedback.</EmptyStateDescription>
				</EmptyState>
			) : (
				<ItemGroup aria-label="Templates">
					{templates.map((template) => (
						<Item key={template.id} asChild variant="outline" className="group">
							<Link href={`/portal/admin/content/surveys/templates/${template.id}`}>
								<ItemContent>
									<ItemTitle className="overflow-visible text-clip whitespace-normal [overflow-wrap:anywhere]">{template.name}</ItemTitle>
									{template.description ? <ItemDescription className="[overflow-wrap:anywhere]">{template.description}</ItemDescription> : null}
									<ItemDescription>
										{template.questionsJson.length} {template.questionsJson.length === 1 ? "question" : "questions"} &middot; {formatEstimate(estimateSeconds(template.questionsJson))}
									</ItemDescription>
								</ItemContent>
								<ItemActions><span className="sr-only">Edit</span><ChevronRight aria-hidden="true" className="size-4 transition-transform group-hover:translate-x-0.5" /></ItemActions>
							</Link>
						</Item>
					))}
				</ItemGroup>
			)}
		</div>
	);
}
