import { notFound, redirect } from "next/navigation";
import { signInPath } from "@/server/auth/sign-in";
import { Bell, CheckCheck } from "lucide-react";
import { getRepositories } from "@/db";
import { Button } from "@/components/codeponents/button";
import { EmptyState, EmptyStateDescription, EmptyStateIcon, EmptyStateTitle } from "@/components/codeponents/empty-state";
import { PageHeader } from "@/components/portal/page-header";
import { PortalPage } from "@/components/portal/page-layout";
import { formatUtc8Day, formatUtc8Time } from "@/lib/date-slots";
import { getActor } from "@/server/auth/actor";
import { isFeatureEnabled } from "@/server/features";
import { markAllNotificationsReadAction } from "./actions";
import { NotificationRow } from "./notification-row";

export const dynamic = "force-dynamic";

function when(createdAt: number): string {
	const date = new Date(createdAt);
	const day = formatUtc8Day(date);
	return day === "Today" || day === "Yesterday" ? `${day}, ${formatUtc8Time(date)}` : day;
}

export default async function NotificationsPage() {
	// The portal layout already redirects signed-out visitors to /signin, so this guard is
	// what a signed-in member hits. Kept above the data loading so a disabled surface
	// never touches a repository.
	if (!isFeatureEnabled("notifications")) notFound();

	const actor = await getActor();
	if (!actor) redirect(await signInPath());

	const repositories = await getRepositories();
	// notifications has no shared-dev internal proxy yet; degrade to an empty feed instead of crashing.
	const items = await repositories.notifications.listFeed(actor, { limit: 50 }).catch(() => []);
	const fresh = items.filter((item) => item.readAt === null);
	const earlier = items.filter((item) => item.readAt !== null);

	return (
		<PortalPage className="gap-7">
			<PageHeader
				title="Notifications"
				description={fresh.length ? `${fresh.length} new notification${fresh.length === 1 ? "" : "s"}` : "You are all caught up."}
				actions={fresh.length ? (
					<form action={markAllNotificationsReadAction}>
						<Button type="submit" variant="outline" size="sm" className="min-h-11 w-fit"><CheckCheck aria-hidden="true" />Mark all read</Button>
					</form>
				) : undefined}
			/>

			{items.length === 0 ? (
				<EmptyState className="rounded-2xl border border-dashed border-code-line/40">
					<EmptyStateIcon><Bell aria-hidden="true" /></EmptyStateIcon>
					<EmptyStateTitle>You are all caught up</EmptyStateTitle>
					<EmptyStateDescription>Event invites, feedback requests and points will show up here.</EmptyStateDescription>
				</EmptyState>
			) : (
				<div className="grid min-w-0 gap-7">
					{[
						{ title: "New", rows: fresh },
						{ title: "Earlier", rows: earlier },
					].map((group) =>
						group.rows.length ? (
							<section key={group.title} className="grid gap-3" aria-label={group.title}>
								<div className="flex items-baseline justify-between gap-3">
									<h2 className="font-heading font-normal text-code-group leading-7 tracking-normal text-code-ink">{group.title}</h2>
									<span className="text-xs tabular-nums text-code-muted">{group.rows.length}</span>
								</div>
								<ul className="grid gap-2">
									{group.rows.map((item) => (
										<li key={item.id} className="min-w-0 rounded-xl border border-code-line/25 bg-code-surface">
											<NotificationRow item={item} when={when(item.createdAt)} />
										</li>
									))}
								</ul>
							</section>
						) : null,
					)}
				</div>
			)}
		</PortalPage>
	);
}
