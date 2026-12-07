import Link from "next/link";
import { useRouter } from "next/navigation";
import { LayoutDashboard } from "lucide-react";
import { crumbFor } from "@/app/portal/admin/nav";
import { SidebarMenu, SidebarMenuButton, SidebarMenuItem } from "@/components/codeponents/sidebar";
import { cn } from "@/lib/utils";
import { adminGroupInfo } from "./admin-group-info";
import type { AdminNavGroup } from "./portal-shell";

export function AdminNavigation({ groups, pathname, mobile = false, onNavigate }: {
	groups: AdminNavGroup[];
	pathname: string;
	mobile?: boolean;
	onNavigate?: () => void;
}) {
	const trail = crumbFor(pathname);
	const router = useRouter();
	const mobileLinkClass = (active: boolean) => cn(
		"flex min-h-14 items-center gap-3 rounded-lg px-3 py-2 text-sm transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring",
		active ? "bg-secondary font-medium text-primary" : "text-muted-foreground hover:bg-secondary/40 hover:text-foreground",
	);
	const navigate = (event: React.MouseEvent<HTMLAnchorElement>, href: string) => {
		if (event.defaultPrevented || event.button !== 0 || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
		event.preventDefault();
		router.push(href);
	};
	const items = groups.flatMap((group) => {
		const Icon = adminGroupInfo[group.segment as keyof typeof adminGroupInfo]?.icon;
		const specificPage = group.pages.some((page) => page.href !== group.href && (pathname === page.href || pathname.startsWith(`${page.href}/`)));
		const sectionOverview = group.pages.some((page) => page.href === group.href)
			? []
			: [{ href: group.href, label: group.label, active: pathname === group.href, Icon }];
		const pages = group.pages.map((page) => ({
			href: page.href,
			label: page.label,
			active: pathname === page.href || (trail.some((crumb) => crumb.href === page.href) && (page.href !== group.href || !specificPage)),
			Icon,
		}));
		return [...sectionOverview, ...pages];
	});

	if (mobile) {
		return (
			<nav className="grid content-start gap-1" aria-label="Admin sections">
				<Link href="/portal/admin" aria-current={pathname === "/portal/admin" ? "page" : undefined} onClick={onNavigate} className={mobileLinkClass(pathname === "/portal/admin")}><LayoutDashboard className="size-5 shrink-0" aria-hidden /><span className="truncate">Overview</span></Link>
				{items.map(({ href, label, active, Icon }) => (
					<Link key={href} href={href} aria-current={active ? "page" : undefined} onClick={onNavigate} className={mobileLinkClass(active)}>
						{Icon ? <Icon className="size-5 shrink-0" aria-hidden /> : null}
					<span className="min-w-0 flex-1 truncate">{label}</span>
					</Link>
				))}
			</nav>
		);
	}

	return (
		<nav className="grid content-start gap-1" aria-label="Admin sections">
			<SidebarMenu>
				<SidebarMenuItem>
					<SidebarMenuButton href="/portal/admin" aria-label="Overview" title="Overview" isActive={pathname === "/portal/admin"} onClick={(event) => navigate(event, "/portal/admin")} className="w-full justify-center text-primary-foreground/75 data-[active=true]:text-primary-foreground xl:justify-start">
						<LayoutDashboard className="size-5" aria-hidden />
						<span className="sr-only xl:not-sr-only xl:flex-1">Overview</span>
					</SidebarMenuButton>
				</SidebarMenuItem>
				{items.map(({ href, label, active, Icon }) => (
					<SidebarMenuItem key={href}>
							<SidebarMenuButton href={href} aria-label={label} title={label} isActive={active} onClick={(event) => navigate(event, href)} className="w-full justify-center text-primary-foreground/75 data-[active=true]:bg-white/10 data-[active=true]:text-primary-foreground xl:justify-start">
							{Icon ? <Icon className="size-5 shrink-0" aria-hidden /> : null}
								<span className="sr-only xl:not-sr-only xl:min-w-0 xl:flex-1 xl:truncate">{label}</span>
						</SidebarMenuButton>
					</SidebarMenuItem>
				))}
			</SidebarMenu>
		</nav>
	);
}
