"use client";

import Link from "next/link";
import { useState } from "react";
import { ArrowRight, Search, X } from "lucide-react";
import type { AdminGroup } from "@/app/portal/admin/nav";
import { Button } from "@/components/codeponents/button";
import { EmptyState as CodeEmptyState, EmptyStateAction, EmptyStateDescription, EmptyStateIcon, EmptyStateTitle } from "@/components/codeponents/empty-state";
import { Item, ItemActions, ItemContent, ItemDescription, ItemTitle } from "@/components/codeponents/item";
import { ListToolbar } from "@/components/codeponents/list-toolbar";
import { cn } from "@/lib/utils";
import { adminGroupInfo } from "./admin-group-info";

export function AdminTools({ groups, showFilters = true }: { groups: AdminGroup[]; showFilters?: boolean }) {
	const [query, setQuery] = useState("");
	const [section, setSection] = useState("all");
	const words = query.trim().toLowerCase().split(/\s+/).filter(Boolean);
	const matches = groups
		.filter((group) => section === "all" || group.segment === section)
		.map((group) => ({
			...group,
			pages: group.pages.filter((page) => words.every((word) => `${group.label} ${page.label} ${page.description}`.toLowerCase().includes(word))),
		}))
		.filter((group) => group.pages.length > 0);
	const count = matches.reduce((total, group) => total + group.pages.length, 0);
	const hasFilters = Boolean(query.trim()) || section !== "all";
	const clearFilters = () => { setQuery(""); setSection("all"); };

	return (
		<div className="grid min-w-0 gap-5">
			<ListToolbar
				aria-label="Find admin tools"
				className="min-w-0"
				search={{
					value: query,
					onValueChange: setQuery,
					label: "Find an admin tool",
					placeholder: "Find a tool, e.g. members or points",
				}}
				filters={showFilters ? (
					<div className="-mx-1 flex max-w-full flex-nowrap gap-1 overflow-x-auto px-1 pb-1" role="group" aria-label="Filter admin tools by section">
						{[{ segment: "all", label: "All tools" }, ...groups].map((group) => (
							<Button key={group.segment} type="button" variant={section === group.segment ? "default" : "ghost"} aria-pressed={section === group.segment} className="h-10 shrink-0 px-3" onClick={() => setSection(group.segment)}>{group.label}</Button>
						))}
					</div>
				) : undefined}
				activeFilters={<span role="status">Showing <span className="font-semibold tabular-nums text-foreground">{count}</span> {count === 1 ? "tool" : "tools"}{hasFilters ? " matching your filters" : " available to your role"}.</span>}
				onClearFilters={hasFilters ? clearFilters : undefined}
			/>
			{matches.length ? (
				<div className={cn("grid min-w-0 items-start gap-x-8 gap-y-8", showFilters && "lg:grid-cols-2")}>
					{matches.map((group) => {
						const info = adminGroupInfo[group.segment as keyof typeof adminGroupInfo];
						const Icon = info?.icon;
						return (
							<section key={group.segment} aria-label={group.label} className="min-w-0">
								{showFilters ? (
									<div className="mb-3 flex items-start gap-3">
										{Icon ? <Icon className="mt-1 size-5 shrink-0 text-accent" aria-hidden /> : null}
										<div>
											<h2 className="font-heading font-normal text-code-section leading-snug tracking-normal text-code-ink"><Link href={group.href} className="rounded-sm underline-offset-4 hover:underline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring">{group.label}</Link></h2>
											<p className="mt-0.5 text-code-ui leading-5 text-muted-foreground">{info?.description}</p>
										</div>
										<span className="ml-auto shrink-0 text-sm font-medium tabular-nums text-muted-foreground" aria-label={`${group.pages.length} tools`}>{group.pages.length}</span>
									</div>
								) : null}
								<ul className="grid min-w-0 gap-0 overflow-hidden rounded-2xl border border-border/70 bg-card divide-y divide-border/70">
									{group.pages.map((page) => (
										<li key={page.href}>
											<Item asChild interactive size="sm" className="rounded-none px-3 py-3 sm:px-4">
												<Link href={page.href}>
													<ItemContent>
														<ItemTitle className="overflow-visible whitespace-normal [overflow-wrap:anywhere] group-hover/item:text-code-accent">{page.label}</ItemTitle>
														<ItemDescription className="text-code-ui leading-5 [overflow-wrap:anywhere]">{page.description}</ItemDescription>
													</ItemContent>
													<ItemActions><ArrowRight className="size-4 text-code-muted group-hover/item:text-code-accent" aria-hidden /></ItemActions>
												</Link>
											</Item>
										</li>
									))}
								</ul>
							</section>
						);
					})}
				</div>
			) : (
				<CodeEmptyState className="gap-3 min-h-0 py-8">
					<EmptyStateIcon className="size-12 rounded-full bg-code-accent-soft text-code-accent [&_svg]:size-6"><Search aria-hidden="true" /></EmptyStateIcon>
					<EmptyStateTitle>No tools match your search</EmptyStateTitle>
					<EmptyStateDescription>Try a task such as attendance, roles or email, or clear the filters.</EmptyStateDescription>
					<EmptyStateAction><Button type="button" variant="outline" onClick={clearFilters}><X aria-hidden="true" /> Clear filters</Button></EmptyStateAction>
				</CodeEmptyState>
			)}
		</div>
	);
}
