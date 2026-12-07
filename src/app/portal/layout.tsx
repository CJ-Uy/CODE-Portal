import type { Viewport } from "next";
import { Suspense } from "react";
import { redirect } from "next/navigation";
import { signInPath } from "@/server/auth/sign-in";
import { getRepositories } from "@/db";
import { NavigationProgress } from "@/components/portal/navigation-progress";
import { NotificationBell } from "@/components/portal/notification-bell";
import { OfflineNotice } from "@/components/portal/offline-notice";
import { PortalShell } from "@/components/portal/portal-shell";
import { getActor } from "@/server/auth/actor";
import type { SessionActor } from "@/server/auth/actor";
import { getMemberForActor } from "@/server/auth/member";
import { hasAnyAdminScope } from "@/server/auth/admin";
import { getFeatureFlags } from "@/server/features";
import { SheetClose } from "@/components/ui/sheet";
import { navPinIconFor } from "@/components/portal/nav-pin-icons";
import type { Repositories } from "@/db/repositories";
import type { NavPin } from "@/db/repositories/navPins";
import { visibleGroups } from "./admin/nav";
import { signOutAction } from "./actions";
import { markAllNotificationsReadAction, markNotificationReadAction } from "./notifications/actions";

export const dynamic = "force-dynamic";

// The installed app draws under the iPhone home indicator; the shell pads its bars with
// env(safe-area-inset-*), which only reports real values with cover. Scoped to the portal so the
// public site keeps the default letterboxing.
export const viewport: Viewport = { viewportFit: "cover" };

type RepositoryPromise = Promise<Repositories>;

function initialsFrom(name: string): string {
	const parts = name.trim().split(/\s+/).slice(0, 2);
	return parts.map((part) => part[0]?.toUpperCase() ?? "").join("") || "M";
}

export default async function PortalLayout({ children }: { children: React.ReactNode }) {
	const actor = await getActor();
	if (!actor) redirect(await signInPath());

	const flags = getFeatureFlags();
	const hasSessionDisplay = Boolean(actor.displayName && actor.email);
	const member = hasSessionDisplay ? null : await getMemberForActor(actor);
	if (!hasSessionDisplay && !member) redirect(await signInPath());

	// Start optional shell reads after auth, but leave them to streamed slots so they
	// cannot hold the shell or the protected route's loading fallback.
	const repositoriesPromise = getRepositories();
	const navPinsPromise = repositoriesPromise.then((repositories) => repositories.navPins.list(actor).catch(() => []));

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
				navPinsDesktop={
					<Suspense fallback={null}>
						<PinnedNavDesktopSlot pinsPromise={navPinsPromise} />
					</Suspense>
				}
				navPinsMobile={
					<Suspense fallback={null}>
						<PinnedNavMobileSlot pinsPromise={navPinsPromise} />
					</Suspense>
				}
				showAdmin={showAdmin}
				adminGroups={adminGroups}
				flags={flags}
				signOutAction={signOutAction}
				bell={
					// The bell is the notifications surface in miniature, so it follows the same flag.
					flags.notifications ? (
						<Suspense fallback={<div aria-hidden className="size-9 rounded-md bg-current/10 motion-safe:animate-pulse" />}>
							<NotificationSlot actor={actor} repositoriesPromise={repositoriesPromise} />
						</Suspense>
					) : null
				}
			>
				{children}
			</PortalShell>
		</>
	);
}

async function NotificationSlot({ actor, repositoriesPromise }: { actor: SessionActor; repositoriesPromise: RepositoryPromise }) {
 const repositories = await repositoriesPromise;
 // Notifications are unavailable through the shared-dev adapter until a future
 // phase wires an internal proxy route, so preserve the empty-feed fallback.
 const [items, unreadCount] = await Promise.all([
  repositories.notifications.listFeed(actor, { limit: 10 }).catch(() => []),
  repositories.notifications.unreadCount(actor).catch(() => 0),
 ]);
 return (
  <NotificationBell
   items={items}
   unreadCount={unreadCount}
   onMarkRead={markNotificationReadAction}
   onMarkAllRead={markAllNotificationsReadAction}
  />
 );
}

async function PinnedNavDesktopSlot({ pinsPromise }: { pinsPromise: Promise<NavPin[]> }) {
 const pins = await pinsPromise;
 if (pins.length === 0) return null;
 return (
  <>
   <p className="px-3 pb-1 pt-3 text-xs font-semibold text-primary-foreground/70">Pinned links</p>
   {pins.map((pin) => {
    const Icon = navPinIconFor(pin.icon);
    return (
     <a
      key={pin.id}
      href={pin.url}
      target="_blank"
      rel="noreferrer"
      className="flex items-center gap-3 rounded-xl px-3 py-2.5 text-sm font-semibold text-primary-foreground/65 transition-colors hover:text-primary-foreground"
     >
      <Icon className="size-5" />
      <span className="flex-1 truncate">{pin.label}</span>
     </a>
    );
   })}
  </>
 );
}

async function PinnedNavMobileSlot({ pinsPromise }: { pinsPromise: Promise<NavPin[]> }) {
 const pins = await pinsPromise;
 if (pins.length === 0) return null;
 return (
  <div className="mt-2 border-t border-border pt-2">
   <h3 className="px-3 pb-1 font-sans text-sm font-semibold text-muted-foreground">Pinned links</h3>
   {pins.map((pin) => {
    const Icon = navPinIconFor(pin.icon);
    return (
     <SheetClose asChild key={pin.id}>
      <a
       href={pin.url}
       target="_blank"
       rel="noreferrer"
       className="flex items-center gap-3 rounded-xl px-3 py-3 text-sm font-semibold hover:bg-muted"
      >
       <span className="grid size-9 place-items-center rounded-lg bg-secondary text-accent">
        <Icon className="size-5" />
       </span>
       <span className="flex-1 truncate">{pin.label}</span>
      </a>
     </SheetClose>
    );
   })}
  </div>
 );
}
