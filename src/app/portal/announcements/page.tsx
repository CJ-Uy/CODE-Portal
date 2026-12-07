import { notFound, redirect } from "next/navigation";
import { signInPath } from "@/server/auth/sign-in";
import { Check, Megaphone, Pin } from "lucide-react";
import { getRepositories } from "@/db";
import { Button } from "@/components/codeponents/button";
import { Card } from "@/components/codeponents/card";
import { EmptyState, EmptyStateDescription, EmptyStateIcon, EmptyStateTitle } from "@/components/codeponents/empty-state";
import { cn } from "@/lib/utils";
import { PageHeader } from "@/components/portal/page-header";
import { PortalPage } from "@/components/portal/page-layout";
import { getActor } from "@/server/auth/actor";
import { isFeatureEnabled } from "@/server/features";
import type { AnnouncementFeedItem } from "@/db/repositories/announcements";
import { markAnnouncementReadAction } from "./actions";

export const dynamic = "force-dynamic";

const DATE = new Intl.DateTimeFormat("en", { timeZone: "Asia/Manila", month: "short", day: "numeric", year: "numeric" });

function AnnouncementCard({ item }: { item: AnnouncementFeedItem }) {
	const paragraphs = item.body.split(/\n{2,}/).filter(Boolean);
	return (
		// The id lets Home link straight to one announcement; scroll-mt clears the sticky top bar.
		<Card id={item.id} className={cn("min-w-0 scroll-mt-24 overflow-hidden border border-code-line/25 p-0", item.unread && "border-code-ring/60")}>
			<article className="grid min-w-0 grid-cols-[3px_minmax(0,1fr)]">
				<span className={cn("bg-transparent", item.unread && "bg-code-ring")} aria-hidden="true" />
				<div className="grid min-w-0 gap-4 p-5 sm:p-6">
					<header className="grid min-w-0 gap-3">
						<div className="flex min-w-0 flex-wrap items-center gap-x-3 gap-y-1 text-sm">
							{item.pinned ? (
								<span className="inline-flex items-center gap-1.5 font-medium text-code-warning">
									<Pin aria-hidden="true" className="size-3.5" />
									Pinned
								</span>
							) : null}
							<span className="font-medium text-code-ink/80">{item.tag}</span>
							<time dateTime={new Date(item.createdAt).toISOString()} className="text-code-muted">
								{DATE.format(item.createdAt)}
							</time>
							{item.unread ? (
								<span className="inline-flex items-center gap-1.5 font-medium text-code-accent">
									<span className="size-2 rounded-full bg-code-ring" aria-hidden="true" />
									New
								</span>
							) : null}
						</div>
						<h2 className="min-w-0 [overflow-wrap:anywhere] font-heading font-normal text-code-group leading-7 tracking-normal text-code-ink">
							{item.title}
						</h2>
					</header>
					<div className="grid max-w-prose gap-3">
						{paragraphs.map((paragraph, index) => (
							<p key={index} className="[overflow-wrap:anywhere] text-sm leading-6 text-code-ink/90">
								{paragraph}
							</p>
						))}
					</div>
					{item.unread ? (
						<form action={markAnnouncementReadAction}>
							<input type="hidden" name="id" value={item.id} />
							<Button type="submit" variant="outline" size="sm" className="min-h-11 w-fit">
								<Check aria-hidden="true" />
								Mark read
							</Button>
						</form>
					) : null}
				</div>
			</article>
		</Card>
	);
}

export default async function AnnouncementsPage() {
	// The portal layout already redirects signed-out visitors to /signin, so this guard is
	// what a signed-in member hits. Kept above the data loading so a disabled surface
	// never touches a repository.
	if (!isFeatureEnabled("announcements")) notFound();

	const actor = await getActor();
	if (!actor) redirect(await signInPath());

	const repositories = await getRepositories();
	const items = await repositories.announcements.listForMember(actor, { limit: 50 }).catch(() => []);
	const pinned = items.filter((item) => item.pinned);
	const rest = items.filter((item) => !item.pinned);

	return (
		<PortalPage className="gap-7">
			<PageHeader
				title="Announcements"
				description="News, reminders, and updates from the CODE officers."
				actions={items.length ? <p className="text-sm tabular-nums text-code-muted">{items.length} {items.length === 1 ? "post" : "posts"}</p> : undefined}
			/>

			{items.length === 0 ? (
				<EmptyState className="rounded-2xl border border-dashed border-code-line/40">
					<EmptyStateIcon><Megaphone aria-hidden="true" /></EmptyStateIcon>
					<EmptyStateTitle>No announcements yet</EmptyStateTitle>
					<EmptyStateDescription>Check back soon for updates from CODE.</EmptyStateDescription>
				</EmptyState>
			) : (
				<div className="grid min-w-0 gap-7">
					<section aria-label="Latest announcements" className="grid min-w-0 content-start gap-4">
						{pinned.length ? <h2 className="font-heading font-normal text-code-compact leading-snug tracking-normal text-code-ink">Pinned updates</h2> : null}
						{pinned.map((item) => <AnnouncementCard key={item.id} item={item} />)}
						{rest.length ? <h2 className="pt-2 font-heading font-normal text-code-compact leading-snug tracking-normal text-code-ink">Latest updates</h2> : null}
						{rest.map((item) => <AnnouncementCard key={item.id} item={item} />)}
					</section>
				</div>
			)}
		</PortalPage>
	);
}
