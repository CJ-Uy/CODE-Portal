import type { Viewport } from "next";
import { Suspense } from "react";
import { redirect } from "next/navigation";
import { signInPath } from "@/server/auth/sign-in";
import { getRepositories } from "@/db";
import { NotificationBellFallback, PortalNotificationBell } from "@/components/portal/portal-notification-bell";
import { OfflineNotice } from "@/components/portal/offline-notice";
import { PortalPinnedLinks } from "@/components/portal/portal-pinned-links";
import { PortalShell } from "@/components/portal/portal-shell";
import { getActor } from "@/server/auth/actor";
import { hasAnyAdminScope } from "@/server/auth/admin";
import { getFeatureFlags } from "@/server/features";
import { visibleGroups } from "./admin/nav";
import { signOutAction } from "./actions";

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
	const actor = await getActor();
	if (!actor) redirect(await signInPath());

	const repositories = await getRepositories();
	const flags = getFeatureFlags();
	const member = await repositories.members.getById(actor, actor.memberId);
	if (!member) redirect(await signInPath());

	const displayName = member.nickname ?? member.fullName ?? member.name ?? member.email;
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
			<OfflineNotice />
			<PortalShell
				member={{ displayName, initials: initialsFrom(displayName), subtitle: member.email }}
				memberId={actor.memberId}
				desktopPinnedLinks={
					<Suspense fallback={null}>
						<PortalPinnedLinks memberId={actor.memberId} variant="desktop" />
					</Suspense>
				}
				mobilePinnedLinks={
					<Suspense fallback={null}>
						<PortalPinnedLinks memberId={actor.memberId} variant="mobile" />
					</Suspense>
				}
				showAdmin={showAdmin}
				adminGroups={adminGroups}
				flags={flags}
				signOutAction={signOutAction}
				bell={flags.notifications ? (
					<Suspense fallback={<NotificationBellFallback />}>
						<PortalNotificationBell memberId={actor.memberId} />
					</Suspense>
				) : null}
			>
				{children}
			</PortalShell>
		</>
	);
}
