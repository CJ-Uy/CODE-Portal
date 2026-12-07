import Link from "next/link";
import { AdminIntro } from "@/components/portal/admin-intro";
import { Inbox, LayoutTemplate, PenLine } from "lucide-react";
import { getRepositories } from "@/db";
import { SendProgress } from "@/components/email/send-progress";
import { Button } from "@/components/codeponents/button";
import { EmptyState, EmptyStateDescription } from "@/components/codeponents/empty-state";
import { Item, ItemContent, ItemMedia, ItemTitle } from "@/components/codeponents/item";
import { requireActor } from "@/server/auth/actor";
import { can } from "@/server/auth/permissions";
import { emailConfigFromEnv } from "@/server/email/db";
import { emailStarters } from "@/lib/email/starters";
import { EmailPricing } from "@/components/email/email-pricing";
import { getPhpRate } from "@/server/email/pricing";
import { CampaignRow, formatManila } from "./campaign-row";

export const dynamic = "force-dynamic";
const MONTHLY_INCLUDED = 3000;

function Section({ title, empty, children, count }: { title: string; empty: string; children: React.ReactNode; count: number }) {
	return (
		<section className="grid gap-2">
			<h2 className="px-3 font-heading font-normal text-code-group leading-7 tracking-normal text-code-ink">{title}</h2>
			{count === 0 ? <EmptyState className="min-h-24 px-3 py-3 text-left justify-items-start"><EmptyStateDescription>{empty}</EmptyStateDescription></EmptyState> : <ul className="grid">{children}</ul>}
		</section>
	);
}

export default async function EmailHomePage() {
	const actor = await requireActor();
	const { email } = await getRepositories();
	const [summary, unread, templates, quote] = await Promise.all([
		email.campaigns.home(actor),
		email.inbox.openUnreadCount(actor),
		can(actor, "email:configure") ? email.templates.list(actor) : Promise.resolve([]),
		getPhpRate(),
	]);
	const config = emailConfigFromEnv();
	const availableTemplates = [...templates.map((t) => ({ ...t, href: `/portal/admin/email/new?template=${t.id}` })), ...emailStarters(config.publicBaseUrl).map((t) => ({ ...t, href: `/portal/admin/email/new?starter=${t.id}` }))];
	const monthPct = Math.min((summary.sentThisMonth / MONTHLY_INCLUDED) * 100, 100);
	const now = new Date();
	const nextMonth = new Date(Date.UTC(now.getUTCFullYear(), now.getUTCMonth() + 1, 1));

	return (
		<div className="grid gap-6">
			<AdminIntro title="Email" whoFor="Manage drafts, scheduled sends and replies" effect="Choose member groups, type an address or paste a recipient list when composing" />
			<div className="flex flex-wrap justify-end gap-3">
				<div className="flex flex-wrap gap-2">
					<Button asChild variant="outline">
						<Link href="/portal/admin/email/inbox">
							<Inbox />
							Replies{unread > 0 ? <span className="ml-1 text-xs font-medium tabular-nums">{unread}<span className="sr-only"> unread</span></span> : null}
						</Link>
					</Button>
					<Button asChild>
						<Link href="/portal/admin/email/new">
							<PenLine />
							New email
						</Link>
					</Button>
				</div>
			</div>

			<div className="grid gap-6 lg:grid-cols-[minmax(0,1fr)_280px]">
				<div className="grid content-start gap-6">
					{summary.sending.length > 0 ? (
						<section className="grid gap-3 rounded-xl border border-[#4986AC] bg-card p-4">
							<h2 className="font-heading font-normal text-code-compact leading-snug tracking-normal text-code-ink">Sending now</h2>
							{summary.sending.map((c) => (
									<Item key={c.id} asChild variant="default" className="items-start flex-col rounded-lg sm:flex-row">
										<Link href={`/portal/admin/email/sends/${c.id}`}>
											<ItemContent><ItemTitle>{c.subject.trim() || "Untitled email"}</ItemTitle></ItemContent>
									<SendProgress status={c.status} total={c.recipientCount} sent={c.sentCount} failed={c.failedCount} skipped={c.skippedCount} scheduledAt={c.scheduledAt} />
										</Link>
									</Item>
							))}
						</section>
					) : null}
					<Section title="Scheduled" empty="Nothing scheduled." count={summary.scheduled.length}>
						{summary.scheduled.map((c, i) => (
							<CampaignRow key={c.id} index={i} campaign={c} meta={`${c.scheduledAt ? formatManila(c.scheduledAt) : ""} · ${c.categoryName ?? "No category"}`} />
						))}
					</Section>
					<Section title="Recent sends" empty="No emails sent yet." count={summary.recent.length}>
						{summary.recent.map((c, i) => (
							<CampaignRow
								key={c.id}
								index={i}
								campaign={c}
								meta={`${c.finishedAt ? formatManila(c.finishedAt) : ""} · ${c.sentCount} sent${c.failedCount ? ` · ${c.failedCount} failed` : ""}`}
							/>
						))}
					</Section>
					<Section title="Drafts" empty="No drafts." count={summary.drafts.length}>
						{summary.drafts.map((c, i) => (
							<CampaignRow key={c.id} index={i} campaign={c} meta={`Edited ${formatManila(c.updatedAt)}`} />
						))}
					</Section>
				</div>

				<aside className="grid content-start gap-4">
					<div className="grid gap-2 rounded-xl border border-border bg-card p-4">
						<div className="flex items-start justify-between gap-2"><p className="text-sm"><span className="font-medium tabular-nums">{summary.sentThisMonth.toLocaleString()}</span> emails sent this month<br /><span className="text-xs text-muted-foreground">{MONTHLY_INCLUDED.toLocaleString()} included per account billing cycle</span></p><EmailPricing quote={quote} /></div>
						<div className="h-1.5 overflow-hidden rounded-full bg-secondary">
							<div className="h-full bg-primary transition-[width] duration-300" style={{ width: `${monthPct}%` }} />
						</div>
						<p className="text-xs text-muted-foreground">
							Calendar count resets {formatManila(nextMonth).split(",")[0]}. Today: {summary.sentToday} of {config.dailyCap} allowed.
						</p>
					</div>
					{availableTemplates.length > 0 ? (
						<div className="grid gap-2 rounded-xl border border-border bg-card p-4">
							<div className="flex items-center justify-between">
								<h2 className="font-heading font-normal text-code-compact leading-snug tracking-normal text-code-ink">Start from a template</h2>
								<Link href={can(actor, "email:configure") ? "/portal/admin/email/templates" : "/portal/admin/email/new"} className="text-sm text-accent underline-offset-2 hover:underline">
									All
								</Link>
							</div>
							<ul className="grid gap-1">
								{availableTemplates.slice(0, 4).map((t) => (
									<li key={t.id}>
									<Item asChild variant="default" size="sm" className="rounded-md">
										<Link href={t.href}><ItemMedia><LayoutTemplate className="size-4" aria-hidden /></ItemMedia><ItemContent><ItemTitle>{t.name}</ItemTitle></ItemContent></Link>
									</Item>
									</li>
								))}
							</ul>
						</div>
					) : null}
				</aside>
			</div>
		</div>
	);
}
