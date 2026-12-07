import { cache } from "react";
import { getRepositories } from "@/db";
import { SidebarMenu, SidebarMenuButton, SidebarMenuItem } from "@/components/codeponents/sidebar";
import { getActor } from "@/server/auth/actor";
import { navPinIconFor } from "./nav-pin-icons";

const loadPinnedLinks = cache(async (memberId: string) => {
	const actor = await getActor();
	if (!actor || actor.memberId !== memberId) return [];
	const repositories = await getRepositories();
	return repositories.navPins.list(actor).catch(() => []);
});

export async function PortalPinnedLinks({ memberId, variant }: { memberId: string; variant: "desktop" | "mobile" }) {
	const pins = await loadPinnedLinks(memberId);
	if (pins.length === 0) return null;

	if (variant === "desktop") {
		return (
			<SidebarMenu className="mt-1">
				{pins.map((pin) => {
					const Icon = navPinIconFor(pin.icon);
					return (
						<SidebarMenuItem key={pin.id}>
							<SidebarMenuButton href={pin.url} target="_blank" rel="noreferrer" aria-label={pin.label} title={pin.label} className="w-full justify-center text-primary-foreground/65 hover:bg-white/5 hover:text-primary-foreground xl:justify-start">
								<Icon className="size-5" aria-hidden="true" />
								<span className="sr-only xl:not-sr-only xl:min-w-0 xl:flex-1 xl:truncate">{pin.label}</span>
							</SidebarMenuButton>
						</SidebarMenuItem>
					);
				})}
			</SidebarMenu>
		);
	}

	return (
		<div className="grid gap-1">
			{pins.map((pin) => {
				const Icon = navPinIconFor(pin.icon);
				return (
					<a key={pin.id} href={pin.url} target="_blank" rel="noreferrer" className="flex min-h-14 items-center gap-3 rounded-lg px-3 py-2 text-sm hover:bg-muted">
						<span className="grid size-9 place-items-center rounded-lg bg-secondary text-accent">
							<Icon className="size-5" aria-hidden="true" />
						</span>
						<span className="min-w-0 flex-1 truncate">{pin.label}</span>
					</a>
				);
			})}
		</div>
	);
}
