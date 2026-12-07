"use client";

import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { Suspense, useRef, useState, type MouseEvent, type PointerEvent } from "react";
import { CalendarPlus, ChevronLeft, ChevronRight, House, LayoutDashboard, Link2, LogOut, Menu, Plus, X } from "lucide-react";
import { MemberCodeCard } from "@/components/member-code-card";
import { Separator } from "@/components/codeponents/separator";
import { Sheet, SheetClose, SheetContent, SheetDescription, SheetTitle } from "@/components/codeponents/sheet";
import { Avatar, AvatarFallback } from "@/components/codeponents/avatar";
import { Button } from "@/components/codeponents/button";
import { BottomNavigation } from "@/components/codeponents/bottom-navigation";
import { Item, ItemActions, ItemContent, ItemDescription, ItemMedia, ItemTitle } from "@/components/codeponents/item";
import { Sidebar, SidebarContent, SidebarFooter, SidebarHeader, SidebarInset, SidebarMenu, SidebarMenuButton, SidebarMenuItem } from "@/components/codeponents/sidebar";
import { SubmitButton } from "@/components/codeponents/submit-button";
import { cn } from "@/lib/utils";
import { Breadcrumb } from "./breadcrumb";
import { AdminNavigation } from "./admin-navigation";
import { NavigationProgress } from "./navigation-progress";
import { adminNav, sectionFor, visiblePrimaryNav, visibleNavGroups, visibleMobileNav, type NavItem } from "./nav-items";
import { PortalCommandMenu, type PortalCommandItem } from "./portal-command-menu";
import type { FeatureFlags } from "@/server/features";
import { crumbFor } from "@/app/portal/admin/nav";

export type AdminNavGroup = { segment: string; label: string; href: string; pages: { href: string; label: string }[] };

export type PortalShellProps = {
	member: { displayName: string; initials: string; subtitle?: string };
	memberId: string;
	desktopPinnedLinks: React.ReactNode;
	mobilePinnedLinks: React.ReactNode;
	showAdmin: boolean;
	adminGroups: AdminNavGroup[];
	/** Release flags, resolved server-side. Plain booleans so they cross the client boundary. */
	flags: FeatureFlags;
	bell: React.ReactNode;
	signOutAction: () => Promise<void>;
	children: React.ReactNode;
};

function isActive(pathname: string, href: string): boolean {
	return href === "/portal" ? pathname === "/portal" : pathname.startsWith(href);
}

function navigateFromAnchor(event: MouseEvent<HTMLAnchorElement>, href: string, router: ReturnType<typeof useRouter>) {
	if (event.defaultPrevented || event.button !== 0 || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
	event.preventDefault();
	router.push(href);
}

function RailItem({ item, pathname }: { item: NavItem; pathname: string }) {
	const Icon = item.icon;
	const on = isActive(pathname, item.href);
	const router = useRouter();
	return (
		<SidebarMenuItem>
			<SidebarMenuButton
				href={item.href}
				isActive={on}
					aria-label={item.label}
					title={item.label}
				onClick={(event) => navigateFromAnchor(event, item.href, router)}
					className="relative w-full justify-center text-primary-foreground/65 hover:bg-white/5 hover:text-primary-foreground focus-visible:ring-secondary data-[active=true]:bg-white/10 data-[active=true]:text-primary-foreground data-[active=true]:before:bg-secondary [&[data-active=true]>svg]:text-secondary xl:justify-start"
			>
				<Icon className="size-5" />
					<span className="sr-only xl:not-sr-only xl:flex-1">{item.label}</span>
			</SidebarMenuButton>
		</SidebarMenuItem>
	);
}

export function PortalShell({ member, memberId, desktopPinnedLinks, mobilePinnedLinks, showAdmin, adminGroups, flags, bell, signOutAction, children }: PortalShellProps) {
	const pathname = usePathname();
	const router = useRouter();
	const [menuOpen, setMenuOpen] = useState(false);
	const [drag, setDrag] = useState({ y: 0, active: false, touched: false });
	const dragStart = useRef<{ id: number; y: number } | null>(null);
	const dragged = useRef(false);

	function changeMenuOpen(next: boolean) {
		setMenuOpen(next);
		if (next) setDrag({ y: 0, active: false, touched: false });
	}

	function startDrag(event: PointerEvent<HTMLButtonElement>) {
		if (!event.isPrimary || event.button !== 0) return;
		dragStart.current = { id: event.pointerId, y: event.clientY };
		dragged.current = false;
		event.currentTarget.setPointerCapture(event.pointerId);
		setDrag({ y: 0, active: true, touched: true });
	}

	function moveDrag(event: PointerEvent<HTMLButtonElement>) {
		if (dragStart.current?.id !== event.pointerId) return;
		const distance = event.clientY - dragStart.current.y;
		if (Math.abs(distance) > 5) dragged.current = true;
		setDrag({ y: Math.max(0, distance), active: true, touched: true });
	}

	function finishDrag(event: PointerEvent<HTMLButtonElement>) {
		if (dragStart.current?.id !== event.pointerId) return;
		const dismiss = event.type === "pointerup" && event.clientY - dragStart.current.y >= 80;
		dragStart.current = null;
		setDrag((current) => ({ ...current, y: dismiss ? current.y : 0, active: false }));
		if (dismiss) changeMenuOpen(false);
	}
	const inAdmin = pathname === "/portal/admin" || pathname.startsWith("/portal/admin/");
	const section = sectionFor(pathname);

	// Flagged-off destinations must not render a link. The pages themselves already 404,
	// but a visible link to a 404 reads as a broken portal rather than an unshipped one.
	const primary = visiblePrimaryNav(flags);
	const groups = visibleNavGroups(flags);
	const desktopItems = [...primary, ...groups.flatMap((group) => group.items)];
	const mobile = visibleMobileNav(flags);
	const sheetItems = groups.flatMap((group) => group.items).filter((item) => !mobile.some((tab) => tab.id === item.id));
	if (showAdmin) sheetItems.push(adminNav);
	const commandItems: PortalCommandItem[] = [
		...primary.map((item) => ({ label: item.label, href: item.href, group: "Workspace" })),
		...groups.flatMap((group) => group.items.map((item) => ({ label: item.label, href: item.href, group: group.label }))),
		...(showAdmin
			? [
					{ label: "Admin overview", href: "/portal/admin", group: "Administration" },
					...adminGroups.flatMap((group) => group.pages.map((page) => ({ label: page.label, href: page.href, group: group.label }))),
				]
			: []),
	];
	const activeMobileItem = mobile.find((item) => isActive(pathname, item.href));
	const mobileNavigationItems = [
		...mobile.slice(0, 2).map((item) => ({ value: item.id, label: item.label, icon: item.icon })),
		{
			value: "quick-actions",
			label: "More",
			icon: Plus,
			ariaLabel: "Open portal menu",
			ariaExpanded: menuOpen,
			action: true,
		},
		...mobile.slice(2).map((item) => ({ value: item.id, label: item.label, icon: item.icon })),
	];

	return (
			<div className={`portal-shell min-h-screen ${pathname === "/portal" ? "bg-code-canvas" : "bg-background"} text-foreground min-[900px]:flex`}>
			<Suspense fallback={null}><NavigationProgress /></Suspense>
			<a href="#portal-content" className="sr-only z-50 rounded-md bg-card px-4 py-3 text-foreground focus:not-sr-only focus:fixed focus:left-4 focus:top-4">Skip to content</a>
			{/* Desktop sidebar rail */}
				<Sidebar className="sticky top-0 hidden h-dvh w-20 shrink-0 gap-1 px-2 py-4 min-[900px]:flex xl:w-60 xl:px-3">
					<SidebarHeader className="mb-3 min-h-[4rem] justify-center border-b border-white/10 px-0 pb-3 xl:justify-start xl:px-2">
						<Link href="/portal" aria-label="Ateneo CODE home" className="flex items-center justify-center gap-2.5 xl:justify-start">
					{/* eslint-disable-next-line @next/next/no-img-element */}
					<img src="/code-falcon-white.png" alt="" className="h-9 w-auto" />
						<span className="hidden flex-col leading-none xl:flex">
						<span className="text-[0.6875rem] font-medium uppercase tracking-[0.2em] text-primary-foreground/70">Ateneo</span>
						<span className="font-sans font-semibold text-xl font-bold leading-tight tracking-normal">CODE</span>
					</span>
					</Link>
				</SidebarHeader>
				<SidebarContent className="portal-nav-scroll min-h-0 px-0 pb-0 pr-1">
				{inAdmin ? (
					<>
						<SidebarMenu>
							<SidebarMenuItem>
									<SidebarMenuButton href="/portal" aria-label="Back to portal" title="Back to portal" onClick={(event) => navigateFromAnchor(event, "/portal", router)} className="w-full justify-center text-primary-foreground/75 hover:bg-white/5 hover:text-primary-foreground xl:justify-start">
									<ChevronLeft className="size-5" />
										<span className="sr-only xl:not-sr-only">Back to portal</span>
								</SidebarMenuButton>
							</SidebarMenuItem>
						</SidebarMenu>
						<Separator className="my-2 bg-white/10" />
						<AdminNavigation groups={adminGroups} pathname={pathname} />
					</>
				) : (
					<nav aria-label="Portal modules">
							<SidebarMenu>
							{desktopItems.map((item) => <RailItem key={item.id} item={item} pathname={pathname} />)}
						</SidebarMenu>
						{desktopPinnedLinks}
					</nav>
				)}
				</SidebarContent>
				<SidebarFooter className="border-t-0 px-0 py-0">
				<div className="mt-auto pt-2">
					{!inAdmin && showAdmin ? (
						<div className="pb-1">
							<SidebarMenu><RailItem item={adminNav} pathname={pathname} /></SidebarMenu>
						</div>
					) : null}
					<Separator className="mb-2 bg-white/10" />
						<Item size="sm" className="flex-col items-center gap-2 rounded-xl border border-white/10 bg-white/[0.035] px-0 py-2 text-primary-foreground xl:flex-row xl:gap-2.5 xl:px-2">
								<ItemMedia variant="avatar" className="bg-transparent">
							<Avatar aria-hidden className="size-9 bg-accent text-accent-foreground">
										<AvatarFallback className="bg-accent text-sm text-accent-foreground">{member.initials}</AvatarFallback>
							</Avatar>
						</ItemMedia>
							<ItemContent className="sr-only xl:not-sr-only xl:grid xl:min-w-0 xl:flex-1">
									<ItemTitle className="text-primary-foreground">{member.displayName}</ItemTitle>
							{member.subtitle ? <ItemDescription className="truncate text-xs text-primary-foreground/60">{member.subtitle}</ItemDescription> : null}
						</ItemContent>
							<ItemActions className="self-center xl:ml-auto xl:self-auto">
							<form action={signOutAction} className="shrink-0">
								<SubmitButton
									type="submit"
									aria-label="Sign out"
									title="Sign out"
									className="grid size-9 place-items-center rounded-lg text-primary-foreground/70 transition-colors hover:bg-white/10 hover:text-primary-foreground"
								>
									<LogOut className="size-4" />
								</SubmitButton>
							</form>
						</ItemActions>
					</Item>
				</div>
				</SidebarFooter>
			</Sidebar>

			<SidebarInset className="min-h-screen w-full">
				{/* Top bar: navy app bar on mobile, light utility bar on desktop. */}
					<header className="sticky top-0 z-30 flex items-center justify-between gap-4 bg-primary px-4 py-3 text-primary-foreground sm:px-6 min-[900px]:border-b min-[900px]:border-border min-[900px]:bg-card min-[900px]:px-8 min-[900px]:text-card-foreground">
						<Link href="/portal" aria-label="Ateneo CODE home" className="flex items-center gap-2 min-[900px]:hidden">
						{/* eslint-disable-next-line @next/next/no-img-element */}
						<img src="/code-falcon-white.png" alt="" className="h-8 w-auto" />
						<span className="flex flex-col leading-none">
							<span className="text-[0.6875rem] font-medium uppercase tracking-[0.18em] text-primary-foreground/70">Ateneo</span>
							<span className="font-sans font-semibold text-lg font-bold leading-tight tracking-normal">CODE</span>
						</span>
					</Link>
						<div className="hidden min-w-0 flex-1 min-[900px]:block">
						{inAdmin ? (
							<Breadcrumb items={[{ label: "Portal", href: "/portal" }, ...crumbFor(pathname)]} />
						) : section.atRoot ? (
							pathname === "/portal" ? null : <p className="truncate text-sm text-muted-foreground">{section.label}</p>
						) : (
								<Link href={section.href} className="inline-flex min-h-10 items-center gap-1 rounded-md text-sm text-muted-foreground underline-offset-4 hover:text-foreground hover:underline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring">
								<ChevronLeft className="size-4" aria-hidden />
								{section.label}
							</Link>
						)}
					</div>
					<div className="flex items-center gap-2">
						<PortalCommandMenu items={commandItems} />
						{bell}
					</div>
				</header>
					{inAdmin ? <div className="border-b border-border/60 bg-card px-4 py-2 sm:px-6 min-[900px]:hidden"><Breadcrumb items={[{ label: "Portal", href: "/portal" }, ...crumbFor(pathname)]} /></div> : null}
				<div id="portal-content" tabIndex={-1} className="mx-auto w-full max-w-6xl flex-1 px-4 py-6 pb-[calc(7rem+env(safe-area-inset-bottom))] outline-none sm:px-6 lg:px-8 lg:py-8 min-[900px]:pb-10">{children}</div>
			</SidebarInset>

			{/* Persistent Codeponents navigation keeps route changes inside the portal frame. */}
			<Sheet open={menuOpen} onOpenChange={changeMenuOpen}>
				{inAdmin ? (
					<BottomNavigation
						items={[
							{ value: "portal", label: "Portal", icon: House },
							{ value: "overview", label: "Overview", icon: LayoutDashboard },
							{ value: "admin-menu", label: "Menu", icon: Menu, ariaLabel: "Open admin menu", ariaExpanded: menuOpen },
						]}
						label="Admin navigation"
						value={pathname === "/portal/admin" ? "overview" : ""}
						onValueChange={(value) => {
							if (value === "admin-menu") changeMenuOpen(true);
							else router.push(value === "portal" ? "/portal" : "/portal/admin");
						}}
							className="fixed inset-x-0 bottom-0 z-40 border-t border-code-line/40 min-[900px]:hidden"
					/>
				) : (
				<BottomNavigation
					items={mobileNavigationItems}
					label="Portal modules"
					value={activeMobileItem?.id ?? ""}
					onValueChange={(value) => {
						if (value === "quick-actions") {
							changeMenuOpen(true);
							return;
						}
						const item = mobile.find((candidate) => candidate.id === value);
						if (item) router.push(item.href);
					}}
						className="fixed inset-x-0 bottom-0 z-40 border-t border-code-line/40 min-[900px]:hidden"
				/>
				)}

				<SheetContent
					side="bottom"
					showCloseButton={false}
					className={cn("max-h-[82dvh] gap-0 overflow-hidden rounded-t-2xl", !drag.active && "motion-safe:transition-transform motion-safe:duration-180 motion-safe:ease-out")}
					style={{ transform: `translateY(${drag.y}px)`, animation: menuOpen && drag.touched ? "none" : undefined }}
				>
					<div className="relative shrink-0">
						<Button
							type="button"
							variant="ghost"
							aria-label="Close menu or drag down"
							className="h-11 w-full touch-none rounded-none hover:bg-transparent"
							onPointerDown={startDrag}
							onPointerMove={moveDrag}
							onPointerUp={finishDrag}
							onPointerCancel={finishDrag}
							onLostPointerCapture={finishDrag}
							onClick={(event) => { if (!event.detail || !dragged.current) changeMenuOpen(false); }}
						>
							<span className="h-1 w-10 rounded-full bg-muted-foreground/50" aria-hidden />
						</Button>
						<SheetTitle className="px-5 pb-4 pr-16">{inAdmin ? "Admin menu" : "Menu"}</SheetTitle>
						<SheetDescription className="sr-only">Drag the handle down to close. Choose an action or go to another page.</SheetDescription>
						<SheetClose asChild><Button type="button" variant="ghost" size="icon" className="absolute right-3 top-11 size-11" aria-label="Close menu"><X className="size-5" /></Button></SheetClose>
					</div>
					<div className="min-h-0 overflow-y-auto overscroll-contain pb-[max(1.5rem,env(safe-area-inset-bottom))]">

					{!inAdmin ? <>
					<div className="px-4 pb-3">
						<MemberCodeCard memberId={memberId} />
					</div>
					<div className="grid grid-cols-2 gap-2 px-4 pb-4">
						<SheetClose asChild>
							<Button asChild variant="secondary" className="h-14 gap-2 rounded-xl px-2"><Link href="/portal/calendar?create=1"><CalendarPlus className="size-5" />Create event</Link></Button>
						</SheetClose>
						<SheetClose asChild>
							<Button asChild variant="secondary" className="h-14 gap-2 rounded-xl px-2"><Link href="/portal/links?create=1"><Link2 className="size-5" />New short link</Link></Button>
						</SheetClose>
					</div>
					</> : null}

							<nav className="flex flex-col gap-1 border-t border-border px-2 pt-3" aria-label="Portal menu">
						{inAdmin ? (
							<>
								<SheetClose asChild>
										<Link href="/portal" className="flex min-h-14 items-center gap-3 rounded-lg px-3 py-2 text-sm hover:bg-muted">
										<span className="grid size-9 place-items-center rounded-lg bg-secondary text-accent">
											<ChevronLeft className="size-5" />
										</span>
										<span className="flex-1">Back to portal</span>
									</Link>
								</SheetClose>
								<AdminNavigation groups={adminGroups} pathname={pathname} mobile onNavigate={() => changeMenuOpen(false)} />
							</>
						) : (
							<>
								{sheetItems.map((item) => {
									const Icon = item.icon;
									return (
										<SheetClose asChild key={item.id}>
											<Link
											href={item.href}
											aria-current={isActive(pathname, item.href) ? "page" : undefined}
												className={cn("flex min-h-14 items-center gap-3 rounded-lg px-3 py-2 text-sm hover:bg-muted focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-ring", isActive(pathname, item.href) && "bg-muted font-medium")}
										>
											<span className="grid size-9 place-items-center rounded-lg bg-secondary text-accent">
												<Icon className="size-5" />
											</span>
											<span className="flex-1">{item.label}</span>
											<ChevronRight className="size-4 text-muted-foreground" />
										</Link>
									</SheetClose>
									);
								})}
								<div onClick={(event) => {
									if (event.target instanceof Element && event.target.closest("a[href]")) changeMenuOpen(false);
								}}>
									{mobilePinnedLinks}
								</div>
							</>
						)}
					</nav>

					<div className="mt-2 border-t border-border px-2 pt-2">
						<form action={signOutAction}>
							<SubmitButton
								type="submit"
												className="flex min-h-14 w-full items-center gap-3 rounded-lg px-3 py-2 text-sm text-destructive hover:bg-muted"
							>
								<span className="grid size-9 place-items-center rounded-lg bg-secondary">
									<LogOut className="size-5" />
								</span>
								Sign out
							</SubmitButton>
						</form>
					</div>
					</div>
				</SheetContent>
			</Sheet>
		</div>
	);
}
