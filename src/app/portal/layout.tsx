import type { Viewport } from "next";
import { redirect } from "next/navigation";
import { signInPath } from "@/server/auth/sign-in";
import { getRepositories } from "@/db";
import { NavigationProgress } from "@/components/portal/navigation-progress";
import { NotificationBell } from "@/components/portal/notification-bell";
import { OfflineNotice } from "@/components/portal/offline-notice";
import { PortalShell } from "@/components/portal/portal-shell";
import { getActor } from "@/server/auth/actor";
import { getMemberForActor } from "@/server/auth/member";
import { hasAnyAdminScope } from "@/server/auth/admin";
import { getFeatureFlags } from "@/server/features";
import { visibleGroups } from "./admin/nav";
import { signOutAction } from "./actions";
import { markAllNotificationsReadAction, markNotificationReadAction } from "./notifications/actions";

export const dynamic = "force-dynamic";

// The installed app draws under the iPhone home indicator; the shell pads its bars with
// env(safe-area-inset-*), which only reports real values with cover. Scoped to the portal so the
// public site keeps the default letterboxing.
export const viewport: Viewport = { viewportFit: "cover" };

function initialsFrom(name: string): string {
	const parts = name.trim().split(/\s+/).slice(0, 2);
	return parts.map((part) => part[0]?.toUpperCase() ?? "").join("") || "M";
}

export default async function PortalLayout({ children }: { children: React.ReactNode }) {
	const [actor, repositories] = await Promise.all([getActor(), getRepositories()]);
	if (!actor) redirect(await signInPath());

	const flags = getFeatureFlags();
	const hasSessionDisplay = Boolean(actor.displayName && actor.email);
	// notifications is unavailable through the shared-dev adapter until a future
	// phase wires an internal proxy route for it; degrade to an empty feed
	// instead of crashing every authed page.
	const [member, feed, unreadCount, navPins] = await Promise.all([
		hasSessionDisplay ? Promise.resolve(null) : getMemberForActor(actor),
		flags.notifications ? repositories.notifications.listFeed(actor, { limit: 10 }).catch(() => []) : Promise.resolve([]),
		flags.notifications ? repositories.notifications.unreadCount(actor).catch(() => 0) : Promise.resolve(0),
		repositories.navPins.list(actor).catch(() => []),
	]);
	if (!hasSessionDisplay && !member) redirect(await signInPath());

	const displayName = actor.displayName ?? member?.nickname ?? member?.fullName ?? member?.name ?? actor.email ?? member?.email ?? "Member";
	const subtitle = actor.email ?? member?.email ?? "";
	const showAdmin = hasAnyAdminScope(actor);
	const adminGroups = showAdmin
		? visibleGroups(actor, flags).map((group) => ({
				segment: group.segment,
				label: group.label,
				href: group.href,
				pages: group.pages.map((page) => ({ href: page.href, label: page.label })),
			}))
		: [];

	return (
		<>
			<NavigationProgress />
			<OfflineNotice />
			<PortalShell
				member={{ displayName, initials: initialsFrom(displayName), subtitle }}
				memberId={actor.memberId}
				navPins={navPins}
				showAdmin={showAdmin}
				adminGroups={adminGroups}
				flags={flags}
				signOutAction={signOutAction}
				bell={
					// The bell is the notifications surface in miniature, so it follows the same flag.
					flags.notifications ? (
						<NotificationBell
							items={feed}
							unreadCount={unreadCount}
							onMarkRead={markNotificationReadAction}
							onMarkAllRead={markAllNotificationsReadAction}
						/>
					) : null
				}
			>
				{children}
			</PortalShell>
		</>
	);
}
