import Link from "next/link";
import { redirect } from "next/navigation";
import { signInPath } from "@/server/auth/sign-in";
import { ArrowRight, BookOpen, Clock, LifeBuoy, Search, SearchX } from "lucide-react";
import { GUIDE_ICONS } from "@/components/guides/guide-meta";
import { Button } from "@/components/codeponents/button";
import { Card, CardContent, CardDescription } from "@/components/codeponents/card";
import { EmptyState, EmptyStateAction, EmptyStateDescription, EmptyStateIcon, EmptyStateTitle } from "@/components/codeponents/empty-state";
import { Field, FieldLabel } from "@/components/codeponents/field";
import { Input } from "@/components/codeponents/input";
import { Item, ItemActions, ItemContent, ItemDescription, ItemMedia, ItemTitle } from "@/components/codeponents/item";
import { AUDIENCE_LABEL, GUIDE_AUDIENCES, GUIDES, type GuideAudience } from "@/lib/guides/content";
import { filterByAudience, parseAudience, searchGuides, visibleGuides } from "@/lib/guides/filter";
import { getActor } from "@/server/auth/actor";
import { can } from "@/server/auth/permissions";
import { isFeatureEnabled } from "@/server/features";

export const dynamic = "force-dynamic";

export default async function GuidesPage({ searchParams }: { searchParams: Promise<{ q?: string | string[]; for?: string | string[] }> }) {
	const actor = await getActor();
	if (!actor) redirect(await signInPath());
	const params = await searchParams;

	const visible = visibleGuides(GUIDES, {
		canAdmin: can(actor, "survey:configure"),
		surveys: isFeatureEnabled("surveys"),
		retention: isFeatureEnabled("retention"),
	});
	// Only offer audience filters this member can see, so CRS never leads to an empty list.
	const audiences = GUIDE_AUDIENCES.filter((audience) => visible.some((guide) => guide.audience === audience));
	const requested = parseAudience(params.for);
	const audience = requested && audiences.includes(requested) ? requested : undefined;
	const q = typeof params.q === "string" ? params.q.trim().slice(0, 100) : "";
	const guides = searchGuides(filterByAudience(visible, audience), q);

	return (
		<div className="grid min-w-0 gap-8">
			<Card className="min-w-0 border border-code-line/25">
				<CardContent className="grid min-w-0 gap-5 p-5 sm:p-7">
					<div className="flex min-w-0 items-start gap-4">
						<span className="grid size-12 shrink-0 place-items-center rounded-xl bg-code-accent-soft text-code-accent">
							<LifeBuoy className="size-6" aria-hidden="true" />
						</span>
						<div className="grid min-w-0 gap-1.5">
							<h1 className="[overflow-wrap:anywhere] font-serif text-code-page font-normal leading-tight tracking-normal text-code-ink text-balance">Find your next step</h1>
							<CardDescription className="max-w-2xl">
								Short, illustrated walkthroughs for using the CODE Portal. Search a task or filter by role.
							</CardDescription>
						</div>
					</div>
					<form action="/portal/guides" role="search" className="flex w-full min-w-0 flex-col gap-2 sm:flex-row">
						{audience ? <input type="hidden" name="for" value={audience} /> : null}
						<Field className="min-w-0 flex-1">
							<FieldLabel htmlFor="guide-search" className="sr-only">Search guides</FieldLabel>
							<div className="relative min-w-0">
								<Search className="pointer-events-none absolute left-3 top-1/2 size-4 -translate-y-1/2 text-code-muted" aria-hidden="true" />
								<Input id="guide-search" type="search" name="q" defaultValue={q} placeholder="Try sign up or attendance" className="min-h-11 pl-9" />
							</div>
						</Field>
						<Button type="submit" className="min-h-11 sm:self-end">
							Search guides
						</Button>
					</form>
				</CardContent>
			</Card>

			<section aria-label="Guides" className="grid min-w-0 gap-4">
				<div className="flex min-w-0 flex-wrap items-center justify-between gap-x-4 gap-y-3">
					<p className="min-w-0 text-sm text-code-muted [overflow-wrap:anywhere]">
						{q ? `${guides.length} ${guides.length === 1 ? "guide matches" : "guides match"} “${q}”` : `${guides.length} ${guides.length === 1 ? "guide" : "guides"}`}
					</p>
					{audiences.length > 1 ? (
						<nav aria-label="Filter by who it's for" className="flex min-w-0 flex-wrap border-b border-code-line/35">
							<AudienceTab label="All" href={hrefFor(undefined, q)} active={!audience} />
							{audiences.map((item) => (
								<AudienceTab key={item} label={AUDIENCE_LABEL[item]} href={hrefFor(item, q)} active={audience === item} />
							))}
						</nav>
					) : null}
				</div>

				{guides.length === 0 ? (
					<EmptyState className="rounded-2xl border border-dashed border-code-line/40">
						<EmptyStateIcon><SearchX aria-hidden="true" /></EmptyStateIcon>
						<EmptyStateTitle>No guides match that</EmptyStateTitle>
						<EmptyStateDescription>Try a shorter word, like event or check in.</EmptyStateDescription>
						<EmptyStateAction>
							<Button asChild variant="outline" size="sm">
								<Link href={hrefFor(audience, "")}>Clear search</Link>
							</Button>
						</EmptyStateAction>
					</EmptyState>
				) : (
					<ul className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
						{guides.map((guide) => {
							const Icon = GUIDE_ICONS[guide.icon];
							return (
								<li key={guide.slug} className="min-w-0">
									<Item asChild interactive variant="outline" className="h-full min-h-60 flex-col items-stretch justify-start gap-4 p-5 transition-colors hover:border-code-ring/70">
										<Link href={`/portal/guides/${guide.slug}`} className="grid h-full min-w-0 gap-4">
											<div className="flex min-w-0 items-start justify-between gap-3">
												<ItemMedia className="size-10 rounded-lg bg-code-accent-soft text-code-accent">
													<Icon className="size-5" aria-hidden="true" />
												</ItemMedia>
												<span className="pt-1 text-sm font-medium text-code-muted">{AUDIENCE_LABEL[guide.audience]}</span>
											</div>
											<ItemContent className="gap-1.5">
												<ItemTitle className="whitespace-normal [overflow-wrap:anywhere]">{guide.title}</ItemTitle>
												<ItemDescription className="text-sm leading-5 [overflow-wrap:anywhere]">{guide.summary}</ItemDescription>
											</ItemContent>
											<ItemActions className="mt-auto ml-0 w-full justify-between text-sm text-code-muted">
												<span className="inline-flex items-center gap-1.5">
													<Clock className="size-3.5" aria-hidden="true" />~{guide.minutes} min · {guide.steps.length} steps
												</span>
												<ArrowRight className="size-4 text-code-accent transition-transform group-hover:translate-x-0.5 motion-reduce:transition-none" aria-hidden="true" />
											</ItemActions>
										</Link>
									</Item>
								</li>
							);
						})}
					</ul>
				)}
			</section>

			{isFeatureEnabled("library") ? (
				<p className="flex min-w-0 flex-wrap items-center gap-x-2 gap-y-1 border-t border-code-line/30 pt-6 text-sm text-code-muted">
					<BookOpen className="size-4 shrink-0 text-code-accent" aria-hidden="true" />
					<span className="min-w-0">Looking for something else?</span>
					<Link href="/portal/library?type=guide" className="font-medium text-code-accent underline-offset-4 hover:underline">
						More guides in the Library
					</Link>
				</p>
			) : null}
		</div>
	);
}

function hrefFor(audience: GuideAudience | undefined, q: string): string {
	const params = new URLSearchParams();
	if (q) params.set("q", q);
	if (audience) params.set("for", audience);
	const query = params.toString();
	return query ? `/portal/guides?${query}` : "/portal/guides";
}

function AudienceTab({ label, href, active }: { label: string; href: string; active: boolean }) {
	return (
		<Link
			href={href}
			aria-current={active ? "page" : undefined}
			className={`inline-flex min-h-10 items-center rounded-none border-b-2 px-3 py-2 text-sm font-medium transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-code-ring/60 ${active ? "border-code-accent text-code-ink" : "border-transparent text-code-muted hover:text-code-ink"}`}
		>
			{label}
		</Link>
	);
}
