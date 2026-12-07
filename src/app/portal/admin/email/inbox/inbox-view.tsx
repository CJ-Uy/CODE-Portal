import Link from "next/link";
import { ArrowLeft, Mail } from "lucide-react";
import { Badge } from "@/components/codeponents/badge";
import { EmptyState, EmptyStateDescription, EmptyStateIcon, EmptyStateTitle } from "@/components/codeponents/empty-state";
import { Item, ItemContent, ItemDescription, ItemTitle } from "@/components/codeponents/item";
import { PageHeader } from "@/components/portal/page-header";
import { PortalPage } from "@/components/portal/page-layout";
import type { ThreadListItem, ThreadView } from "@/db/repositories/email-inbox";
import { cn } from "@/lib/utils";
import { formatManila } from "../campaign-row";
import { MessageBody, ReplyBox, ThreadControls } from "./thread-controls";

type Folder = "open" | "done";
type Filter = "all" | "mine" | "unassigned";

export function InboxView({
	folder,
	filter,
	threads,
	view,
	assignees,
}: {
	folder: Folder;
	filter: Filter;
	threads: ThreadListItem[];
	view: ThreadView | null;
	assignees: { id: string; name: string }[];
}) {
	const query = `?folder=${folder}&filter=${filter}`;
	const listHref = `/portal/admin/email/inbox${query}`;

	return (
		<PortalPage className="gap-5">
			<PageHeader title="Replies" description="Replies to CODE emails land here. Members see your answer from the same sender." />
			<div className="grid min-h-[60dvh] overflow-hidden rounded-xl border border-border bg-card md:grid-cols-[340px_minmax(0,1fr)]">
				<div className={cn("grid content-start border-border md:border-r", view && "max-md:hidden")}>
					<div className="flex flex-wrap items-stretch gap-x-4 border-b border-border px-3">
						{(["open", "done"] as const).map((f) => (
							<Link key={f} href={`/portal/admin/email/inbox?folder=${f}&filter=${filter}`} aria-current={folder === f ? "page" : undefined} className="border-b-2 border-transparent py-2 text-sm capitalize transition-colors hover:text-foreground aria-[current=page]:border-primary aria-[current=page]:font-medium">
								{f}
							</Link>
						))}
						<span className="my-2 w-px bg-border" aria-hidden />
						{(["all", "mine", "unassigned"] as const).map((f) => (
							<Link key={f} href={`/portal/admin/email/inbox?folder=${folder}&filter=${f}`} aria-current={filter === f ? "page" : undefined} className="border-b-2 border-transparent py-2 text-sm capitalize transition-colors hover:text-foreground aria-[current=page]:border-primary aria-[current=page]:font-medium">
								{f}
							</Link>
						))}
					</div>
					{threads.length === 0 ? (
						<EmptyState className="min-h-56"><EmptyStateIcon><Mail /></EmptyStateIcon><EmptyStateTitle>{folder === "open" ? "You're caught up" : "Nothing marked done"}</EmptyStateTitle><EmptyStateDescription>{folder === "open" ? "No open replies right now." : "Replies you mark done will appear here."}</EmptyStateDescription></EmptyState>
					) : (
						<ul className="grid divide-y divide-border">
							{threads.map((t, i) => (
								<li key={t.id} className="row-enter" style={{ animationDelay: `${Math.min(i, 8) * 25}ms` }}>
									<Item asChild variant={view?.thread.id === t.id ? "muted" : "default"} className="rounded-none">
										<Link href={`/portal/admin/email/inbox/${t.id}${query}`} aria-current={view?.thread.id === t.id ? "page" : undefined}>
											<ItemContent>
												<span className="flex min-w-0 items-center gap-2">
													{t.unread ? <Badge tone="info" appearance="minimal" dot><span className="sr-only">Unread</span></Badge> : null}
													<ItemTitle className="min-w-0 flex-1">{t.memberName ?? t.fromName ?? t.fromEmail}</ItemTitle>
													<span className="shrink-0 text-xs text-muted-foreground">{formatManila(t.lastMessageAt)}</span>
												</span>
												<ItemDescription className="truncate text-sm">{t.subject}</ItemDescription>
												<ItemDescription className="flex min-w-0 gap-2">
													{t.campaignSubject ? <span className="min-w-0 truncate">Re: {t.campaignSubject}</span> : null}
													{t.isAuto ? <span className="shrink-0">Auto-reply</span> : null}
													{t.assigneeName ? <span className="shrink-0">· {t.assigneeName}</span> : null}
												</ItemDescription>
											</ItemContent>
										</Link>
									</Item>
								</li>
							))}
						</ul>
					)}
				</div>

				<div className={cn("grid content-start gap-4 p-4", !view && "max-md:hidden")}>
					{view ? (
						<>
							<Link href={listHref} className="inline-flex items-center gap-1 justify-self-start text-sm text-muted-foreground hover:text-foreground md:hidden">
								<ArrowLeft className="size-4" aria-hidden />
								Replies
							</Link>
							<div className="flex flex-wrap items-start justify-between gap-3">
								<div className="grid min-w-0 gap-1">
									<h2 className="min-w-0 break-all font-heading font-normal text-code-group leading-7 tracking-normal text-code-ink">{view.thread.subject}</h2>
									<p className="min-w-0 break-all text-sm text-muted-foreground">
										{view.thread.memberName ? `${view.thread.memberName} · ` : ""}
										{view.thread.fromEmail}
										{view.thread.memberName ? "" : " · not a member"}
									</p>
									{view.thread.campaignId ? (
										<Link href={`/portal/admin/email/sends/${view.thread.campaignId}`} className="min-w-0 justify-self-start break-all text-xs text-accent underline-offset-2 hover:underline">
											Re: {view.thread.campaignSubject}
										</Link>
									) : null}
								</div>
								<ThreadControls threadId={view.thread.id} status={view.thread.status} assigneeId={view.thread.assigneeId} assignees={assignees} backHref={listHref} />
							</div>
							<ol className="grid gap-3">
								{view.messages.map((m) => (
									<li key={m.id} className={cn("row-enter grid gap-2 border-l-2 py-2 pl-4", m.direction === "out" ? "border-[#90B4CC] md:ml-10" : "border-border")}>
										<div className="flex min-w-0 flex-wrap items-center justify-between gap-2 text-xs text-muted-foreground">
											<span className="min-w-0 break-all">{m.direction === "out" ? `You replied as ${m.fromEmail}` : m.fromEmail}</span>
											<span>{formatManila(m.createdAt)}</span>
										</div>
										<MessageBody text={m.text} html={m.direction === "in" ? m.html : null} />
									</li>
								))}
							</ol>
							<ReplyBox threadId={view.thread.id} to={view.thread.fromEmail} />
						</>
					) : (
						<EmptyState className="min-h-56 self-center"><EmptyStateIcon><Mail /></EmptyStateIcon><EmptyStateTitle>Select a reply</EmptyStateTitle><EmptyStateDescription>Choose a message from the list to read the conversation.</EmptyStateDescription></EmptyState>
					)}
				</div>
			</div>
		</PortalPage>
	);
}
