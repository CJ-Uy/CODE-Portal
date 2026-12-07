import Link from "next/link";
import { ArrowRight, Inbox, Mail, Settings2 } from "lucide-react";
import { getRepositories } from "@/db";
import { Badge } from "@/components/codeponents/badge";
import { Button } from "@/components/codeponents/button";
import { EmptyState, EmptyStateDescription, EmptyStateIcon, EmptyStateTitle } from "@/components/codeponents/empty-state";
import { Item, ItemActions, ItemContent, ItemDescription, ItemMedia, ItemTitle } from "@/components/codeponents/item";
import { PageHeader } from "@/components/portal/page-header";
import { PortalPage } from "@/components/portal/page-layout";
import { requireActor } from "@/server/auth/actor";

export const dynamic = "force-dynamic";
const DATE = new Intl.DateTimeFormat("en", { timeZone: "Asia/Manila", month: "short", day: "numeric" });

export default async function MailPage() {
	const actor = await requireActor();
	const { email } = await getRepositories();
	const items = await email.member.listArchive(actor);
	return (
		<PortalPage className="gap-6">
			<PageHeader
				title="Mail"
				description="Every CODE email sent to you, in one place."
				actions={
					<Button asChild variant="outline" className="min-h-11">
						<Link href="/portal/mail/preferences"><Settings2 aria-hidden="true" />Email preferences</Link>
					</Button>
				}
			/>
			{items.length === 0 ? (
				<EmptyState className="rounded-2xl border border-dashed border-code-line/40">
					<EmptyStateIcon><Inbox aria-hidden="true" /></EmptyStateIcon>
					<EmptyStateTitle>No emails yet</EmptyStateTitle>
					<EmptyStateDescription>When officers email members, a copy lands here too.</EmptyStateDescription>
				</EmptyState>
			) : (
				<ul className="grid gap-2">
					{items.map((item, i) => (
						<li key={item.deliveryId} className="row-enter min-w-0" style={{ animationDelay: `${Math.min(i, 8) * 25}ms` }}>
							<Item asChild interactive variant="outline" className="min-h-20 gap-3 p-3 sm:p-4">
								<Link href={`/portal/mail/${item.deliveryId}`}>
									<ItemMedia className={`size-10 rounded-xl ${item.readAt ? "bg-code-quiet text-code-muted" : "bg-code-accent-soft text-code-accent"}`}>
										<Mail aria-hidden="true" className="size-4" />
									</ItemMedia>
									<ItemContent className="gap-1">
										<div className="flex min-w-0 flex-wrap items-center gap-2">
											<ItemTitle className="min-w-0 whitespace-normal [overflow-wrap:anywhere]">{item.subject}{item.readAt ? null : <span className="sr-only"> (unread)</span>}</ItemTitle>
											{item.readAt ? null : <Badge tone="info" appearance="tinted">Unread</Badge>}
										</div>
										<ItemDescription className="truncate text-sm">{item.preheader || item.senderName}</ItemDescription>
										{item.categoryName ? <Badge tone="neutral" appearance="minimal" className="w-fit">{item.categoryName}</Badge> : null}
									</ItemContent>
									<ItemActions className="gap-2 text-xs text-code-muted">
										<time dateTime={item.sentAt?.toISOString()} className="shrink-0">{item.sentAt ? DATE.format(item.sentAt) : ""}</time>
										<ArrowRight aria-hidden="true" className="hidden size-4 text-code-accent sm:block" />
									</ItemActions>
								</Link>
							</Item>
						</li>
					))}
				</ul>
			)}
		</PortalPage>
	);
}
