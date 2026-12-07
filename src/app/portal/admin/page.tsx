import Link from "next/link";
import { ArrowRight, ExternalLink, Link2 } from "lucide-react";
import { AdminTools } from "@/components/portal/admin-tools";
import { PageHeader } from "@/components/portal/page-header";
import { Button } from "@/components/codeponents/button";
import { EmptyState as CodeEmptyState, EmptyStateDescription, EmptyStateIcon, EmptyStateTitle } from "@/components/codeponents/empty-state";
import { Item, ItemActions, ItemContent, ItemDescription, ItemGroup, ItemMedia, ItemTitle } from "@/components/codeponents/item";
import { getRepositories } from "@/db";
import { requireActor } from "@/server/auth/actor";
import { can } from "@/server/auth/permissions";
import { getFeatureFlags } from "@/server/features";
import { visibleGroups } from "./nav";

export const dynamic = "force-dynamic";

export default async function AdminDashboardPage() {
	const actor = await requireActor();
	const repositories = await getRepositories();
	// quick links has no shared-dev internal proxy yet; degrade to an empty list instead of crashing.
	const quickLinks = can(actor, "nav:configure") ? await repositories.quickLinks.list(actor).catch(() => []) : [];
	const groups = visibleGroups(actor, getFeatureFlags());
	const canConfigureNavigation = can(actor, "nav:configure");

	return (
		<div className="grid min-w-0 gap-8">
			<PageHeader title="Admin" description="Manage CODE members, communications and records. Find a tool below to get started." />

			<section aria-labelledby="admin-tools-title" className="grid min-w-0 gap-3">
				<div className="flex flex-wrap items-end justify-between gap-2">
					<div>
						<h2 id="admin-tools-title" className="font-heading font-normal text-code-section leading-snug tracking-normal text-code-ink">Administration tools</h2>
						<p className="mt-1 text-code-ui text-muted-foreground">Search by task or narrow the list to one section.</p>
					</div>
				</div>
				<AdminTools groups={groups} />
			</section>

			{canConfigureNavigation ? (
				<section className="grid min-w-0 gap-3 border-t border-border/70 pt-7" aria-labelledby="member-shortcuts">
					<div className="flex flex-wrap items-end justify-between gap-3">
						<div>
							<h2 id="member-shortcuts" className="font-heading font-normal text-code-section leading-snug tracking-normal text-code-ink">Member dashboard shortcuts</h2>
							<p className="mt-1 text-code-ui text-muted-foreground">Shared resources members see on their dashboard.</p>
						</div>
						<Button asChild variant="outline" className="min-h-11">
							<Link href="/portal/admin/system/quick-links">Manage shortcuts <ArrowRight /></Link>
						</Button>
					</div>
					{quickLinks.length === 0 ? (
						<CodeEmptyState className="gap-3 min-h-40 rounded-2xl border border-dashed border-border/80 bg-card px-5 py-6">
							<EmptyStateIcon className="size-12 rounded-full bg-code-accent-soft text-code-accent [&_svg]:size-6"><Link2 aria-hidden="true" /></EmptyStateIcon>
							<EmptyStateTitle>No shortcuts yet</EmptyStateTitle>
							<EmptyStateDescription>Add a shortcut to give members quick access to a shared resource.</EmptyStateDescription>
						</CodeEmptyState>
					) : (
						<ItemGroup className="gap-0 overflow-hidden rounded-2xl border border-border/70 bg-card divide-y divide-border/70 sm:grid-cols-2 sm:divide-x">
							{quickLinks.map((link) => (
								<Item key={link.id} asChild interactive className="rounded-none px-3 py-3 sm:px-4">
									<a href={link.url} target="_blank" rel="noreferrer">
										<ItemMedia className="rounded-lg bg-secondary/60 text-accent"><Link2 className="size-4" aria-hidden /></ItemMedia>
										<ItemContent>
											<ItemTitle className="overflow-visible whitespace-normal font-normal [overflow-wrap:anywhere]">{link.label}</ItemTitle>
											<ItemDescription className="truncate">{link.url}</ItemDescription>
										</ItemContent>
										<ItemActions><ExternalLink className="size-4 text-muted-foreground" aria-hidden /><span className="sr-only">Opens in a new tab</span></ItemActions>
									</a>
								</Item>
							))}
						</ItemGroup>
					)}
				</section>
			) : null}
		</div>
	);
}
