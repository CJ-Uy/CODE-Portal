import Link from "next/link";
import { AdminIntro } from "@/components/portal/admin-intro";
import { redirect } from "next/navigation";
import { signInPath } from "@/server/auth/sign-in";
import { getRepositories } from "@/db";
import { Badge } from "@/components/codeponents/badge";
import { ActivityFeed, type ActivityFeedEntry } from "@/components/codeponents/activity-feed";
import { EmptyState, EmptyStateDescription, EmptyStateIcon, EmptyStateTitle } from "@/components/codeponents/empty-state";
import { ScrollText } from "lucide-react";
import { getActor } from "@/server/auth/actor";
import { hasAnyAdminScope } from "@/server/auth/admin";
import type { AuditCategory } from "@/db/repositories/audit";
import { actorDisplay, describeAudit, type AuditPhraseInput } from "@/lib/audit-phrasing";

export const dynamic = "force-dynamic";

const CATEGORIES: AuditCategory[] = [
	"role",
	"event",
	"retention",
	"survey",
	"link",
	"member",
	"announcement",
	"library",
	"email",
	"gallery",
];

function formatRelativeTime(value: Date): string {
	const seconds = Math.max(0, Math.floor((Date.now() - value.getTime()) / 1000));
	if (seconds < 60) return `${seconds}s ago`;
	if (seconds < 60 * 60) return `${Math.floor(seconds / 60)}m ago`;
	if (seconds < 60 * 60 * 24) return `${Math.floor(seconds / (60 * 60))}h ago`;
	return `${Math.floor(seconds / (60 * 60 * 24))}d ago`;
}

function auditFilterHref(category?: AuditCategory, actorMemberId?: string): string {
	const params = new URLSearchParams();
	if (category) params.set("category", category);
	if (actorMemberId) params.set("actor", actorMemberId);
	const query = params.toString();
	return `/portal/admin/system/audit${query ? `?${query}` : ""}`;
}

export default async function AdminAuditPage({
	searchParams,
}: {
	searchParams: Promise<{ actor?: string; category?: string }>;
}) {
	const actor = await getActor();
	if (!actor) redirect(await signInPath());
	if (!hasAnyAdminScope(actor)) redirect("/portal");

	const params = await searchParams;
	const category = CATEGORIES.includes(params.category as AuditCategory) ? (params.category as AuditCategory) : undefined;
	const actorMemberId = params.actor || undefined;
	const repositories = await getRepositories();
	const entries = await repositories.audit.list(actor, { actorMemberId, category, limit: 100 }).catch(() => []);
	const activityItems: ActivityFeedEntry[] = entries.map((entry) => {
		const phraseInput: AuditPhraseInput = {
			action: entry.action,
			actorName: entry.actorName,
			actorContext: entry.actorContext,
			sharedTokenLabel: entry.sharedTokenLabel,
			targetLabel: entry.targetLabel,
			targetMemberName: entry.targetMemberName,
			detail: entry.detail,
		};
		const sentence = describeAudit(phraseInput);
		const phraseEnd = entry.detail ? sentence.length - entry.detail.length - 3 : sentence.length;
		const phrase = sentence.slice(0, phraseEnd);
		const targetIndex = entry.targetLabel ? phrase.lastIndexOf(entry.targetLabel) : -1;
		const targetHref = entry.targetType === "event" ? `/portal/calendar/${encodeURIComponent(entry.targetId)}` : null;
		const actorHref = entry.actorMemberId && entry.actorContext !== "shared_dev_token" ? auditFilterHref(category, entry.actorMemberId) : null;
		const title = (
			<>
				{actorHref ? <Link href={actorHref} className="font-medium text-code-ink underline-offset-4 hover:underline">{actorDisplay(phraseInput)}</Link> : <span className="font-medium text-code-ink">{actorDisplay(phraseInput)}</span>}
				{" "}
				{targetIndex >= 0 && entry.targetLabel ? (
					<>
						{phrase.slice(0, targetIndex)}
						{targetHref ? <Link href={targetHref} className="font-medium underline-offset-4 hover:underline">{entry.targetLabel}</Link> : entry.targetLabel}
						{phrase.slice(targetIndex + entry.targetLabel.length)}
					</>
				) : phrase}
			</>
		);
		return {
			id: entry.id,
			title,
			description: entry.detail || undefined,
			timestamp: formatRelativeTime(entry.createdAt),
			dateTime: entry.createdAt.toISOString(),
			action: <Badge className="capitalize">{entry.category}</Badge>,
		};
	});

	return (
		<div className="grid gap-5">
			<AdminIntro title="Activity log" whoFor="Review the most recent 100 recorded actions" />

			<nav aria-label="Filter activity by category" className="flex flex-wrap gap-x-4 gap-y-2 border-b border-border/60 pb-2 text-sm">
				<FilterLink label="All" href="/portal/admin/system/audit" active={!category} />
				{CATEGORIES.map((cat) => (
					<FilterLink key={cat} label={cat} href={`/portal/admin/system/audit?category=${cat}`} active={category === cat} />
				))}
				{actorMemberId ? <FilterLink label="Clear" href={auditFilterHref(category)} active={false} /> : null}
			</nav>

			{entries.length === 0 ? (
				<EmptyState className="rounded-xl border border-dashed"><EmptyStateIcon><ScrollText /></EmptyStateIcon><EmptyStateTitle>No audit entries</EmptyStateTitle><EmptyStateDescription>Recorded actions will appear here.</EmptyStateDescription></EmptyState>
			) : (
				<ActivityFeed title="Recorded actions" items={activityItems} className="shadow-none" />
			)}
		</div>
	);
}

function FilterLink({ label, href, active }: { label: string; href: string; active: boolean }) {
	return (
		<Link
			href={href}
			aria-current={active ? "page" : undefined}
			className={active ? "font-medium capitalize text-code-ink underline decoration-accent underline-offset-4" : "capitalize text-muted-foreground underline-offset-4 hover:text-code-ink hover:underline"}
		>
			{label}
		</Link>
	);
}
