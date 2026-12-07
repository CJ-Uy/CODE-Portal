import { Bell } from "lucide-react";
import { getRepositories } from "@/db";
import { getActor } from "@/server/auth/actor";
import { markAllNotificationsReadAction, markNotificationReadAction } from "@/app/portal/notifications/actions";
import { NotificationBell } from "./notification-bell";

export function NotificationBellFallback() {
	return (
		<span aria-hidden className="grid size-9 place-items-center rounded-lg text-muted-foreground">
			<Bell className="size-4 opacity-40" />
		</span>
	);
}

export async function PortalNotificationBell({ memberId }: { memberId: string }) {
	const actor = await getActor();
	if (!actor || actor.memberId !== memberId) return null;

	const repositories = await getRepositories();
	// Notification data is optional chrome. A slow or unavailable feed must not hold up the portal.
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
