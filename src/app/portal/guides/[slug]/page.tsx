import { notFound, redirect } from "next/navigation";
import { signInPath } from "@/server/auth/sign-in";
import { Clock, Lightbulb } from "lucide-react";
import { AnnotatedShot } from "@/components/guides/annotated-shot";
import { AUDIENCE_TONE, GUIDE_ICONS } from "@/components/guides/guide-meta";
import { GuideNeighbours } from "@/components/guides/guide-neighbours";
import { Breadcrumb, BreadcrumbItem, BreadcrumbLink, BreadcrumbList, BreadcrumbPage, BreadcrumbSeparator } from "@/components/codeponents/breadcrumb";
import { Badge } from "@/components/codeponents/badge";
import { Card, CardContent } from "@/components/codeponents/card";
import { AUDIENCE_LABEL, GUIDES } from "@/lib/guides/content";
import { neighbours, visibleGuides } from "@/lib/guides/filter";
import { getActor } from "@/server/auth/actor";
import { can } from "@/server/auth/permissions";
import { isFeatureEnabled } from "@/server/features";

export const dynamic = "force-dynamic";

export default async function GuidePage({ params }: { params: Promise<{ slug: string }> }) {
	const actor = await getActor();
	if (!actor) redirect(await signInPath());
	const { slug } = await params;

	// A guide this member can't see (admin-only, or behind a flag that's off) 404s like an unknown slug.
	const visible = visibleGuides(GUIDES, {
		canAdmin: can(actor, "survey:configure"),
		surveys: isFeatureEnabled("surveys"),
		retention: isFeatureEnabled("retention"),
	});
	const guide = visible.find((item) => item.slug === slug);
	if (!guide) notFound();
	const { prev, next } = neighbours(guide.slug, visible);
	const Icon = GUIDE_ICONS[guide.icon];

	return (
		<article className="mx-auto grid w-full min-w-0 max-w-3xl gap-8">
			<div className="grid min-w-0 gap-5">
				<Breadcrumb>
					<BreadcrumbList>
						<BreadcrumbItem><BreadcrumbLink href="/portal/guides">Guides</BreadcrumbLink></BreadcrumbItem>
						<BreadcrumbSeparator />
						<BreadcrumbItem><BreadcrumbPage>{guide.title}</BreadcrumbPage></BreadcrumbItem>
					</BreadcrumbList>
				</Breadcrumb>
				<header className="grid min-w-0 gap-3">
					<div className="flex min-w-0 flex-wrap items-center gap-x-3 gap-y-2">
						<span className="grid size-10 shrink-0 place-items-center rounded-lg bg-code-accent-soft text-code-accent">
							<Icon className="size-5" aria-hidden="true" />
						</span>
						<Badge tone={AUDIENCE_TONE[guide.audience]} appearance="tinted">{AUDIENCE_LABEL[guide.audience]}</Badge>
						<span className="inline-flex items-center gap-1.5 text-sm text-code-muted">
							<Clock className="size-3.5" aria-hidden="true" />~{guide.minutes} min
						</span>
					</div>
					<h1 className="min-w-0 [overflow-wrap:anywhere] font-serif text-code-page font-normal leading-tight tracking-normal text-code-ink text-balance">{guide.title}</h1>
					<p className="min-w-0 max-w-2xl text-code-muted [overflow-wrap:anywhere]">{guide.summary}</p>
				</header>
			</div>

			<ol className="grid min-w-0 border-t border-border/60 pt-8">
				{guide.steps.map((step, index) => {
					const last = index === guide.steps.length - 1;
					return (
						<li key={step.title} className={`relative grid min-w-0 grid-cols-[2rem_minmax(0,1fr)] gap-x-3 sm:gap-x-5 ${last ? "" : "pb-12"}`}>
							{last ? null : <span aria-hidden="true" className="absolute bottom-0 left-4 top-10 w-px -translate-x-1/2 bg-code-line/50" />}
							<span aria-hidden="true" className="z-10 grid size-8 place-items-center rounded-full border border-code-line/50 bg-code-page font-sans font-semibold text-sm font-semibold text-code-accent">
								{index + 1}
							</span>
							<Card className="min-w-0 border border-code-line/25">
							<CardContent className="grid min-w-0 gap-5 p-4 sm:p-5">
								<div className="grid min-w-0 gap-1.5 pt-0.5">
									<h2 className="[overflow-wrap:anywhere] font-heading font-normal text-code-group leading-7 tracking-normal text-code-ink">
										<span className="sr-only">Step {index + 1}: </span>
										{step.title}
									</h2>
									<p className="text-code-muted [overflow-wrap:anywhere]">{step.body}</p>
								</div>
								{step.image ? <AnnotatedShot image={step.image} /> : null}
								{step.tip ? (
									<p className="flex min-w-0 items-start gap-2.5 rounded-lg border border-code-line/30 bg-code-quiet/40 p-3 text-sm text-code-ink">
										<Lightbulb className="mt-0.5 size-4 shrink-0 text-code-accent" aria-hidden="true" />
										<span className="min-w-0 [overflow-wrap:anywhere]">
											<span className="font-semibold">Tip: </span>
											{step.tip}
										</span>
									</p>
								) : null}
							</CardContent>
							</Card>
						</li>
					);
				})}
			</ol>

			<GuideNeighbours prev={prev} next={next} />
		</article>
	);
}
