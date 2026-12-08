import Link from "next/link";
import { ArrowRight, BookOpen, MessageSquare, QrCode } from "lucide-react";
import { EventScanPanel } from "@/components/event-scan-panel";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { RetentionProgress } from "@/components/portal/overview-metrics";
import { DateTile } from "@/components/portal/date-tile";
import { formatUtc8Day, formatUtc8Time, toLocalDate } from "@/lib/date-slots";
import { KIND_LABELS } from "@/lib/library/taxonomy";
import type { EventRecord } from "@/db/repositories/events";
import type { OverviewSummary } from "@/db/repositories/overview";
import type { AnnouncementFeedItem } from "@/db/repositories/announcements";
import type { LibraryCard } from "@/db/repositories/library";
import type { TermOption } from "@/db/repositories/retention";

export function HomeSectionSkeleton({ rows = 2 }: { rows?: number }) {
	return (
		<section aria-hidden className="min-w-0 rounded-lg border bg-card shadow-sm">
			<div className="flex items-center justify-between gap-3 p-5 pb-2">
				<div className="h-5 w-32 animate-pulse rounded bg-muted motion-reduce:animate-none" />
				<div className="h-5 w-16 animate-pulse rounded bg-muted motion-reduce:animate-none" />
			</div>
			<div className="space-y-2 px-2 pb-2">
				{Array.from({ length: rows }, (_, index) => (
					<div key={index} className="flex min-h-[4.5rem] items-center gap-3 rounded-md px-3 py-3">
						<div className="size-10 shrink-0 animate-pulse rounded-lg bg-muted motion-reduce:animate-none" />
						<div className="min-w-0 flex-1 space-y-2">
							<div className="h-4 w-3/4 animate-pulse rounded bg-muted motion-reduce:animate-none" />
							<div className="h-3 w-1/2 animate-pulse rounded bg-muted motion-reduce:animate-none" />
						</div>
					</div>
				))}
			</div>
		</section>
	);
}

export function RetentionSectionSkeleton() {
	return (
		<div aria-hidden className="min-h-40 rounded-lg border bg-card p-5 shadow-sm">
			<div className="h-6 w-36 animate-pulse rounded bg-muted motion-reduce:animate-none" />
			<div className="mt-3 h-4 w-44 animate-pulse rounded bg-muted motion-reduce:animate-none" />
			<div className="mt-8 h-3 w-full animate-pulse rounded bg-muted motion-reduce:animate-none" />
		</div>
	);
}

export async function PendingFormNotice({ summaryPromise, surveysEnabled }: { summaryPromise: Promise<OverviewSummary>; surveysEnabled: boolean }) {
	const summary = await summaryPromise;
	const pendingForms = surveysEnabled && summary.oldestPendingSurveyId ? summary.pendingSurveys : 0;
	if (pendingForms === 0) return null;

	return (
		<Link
			href={`/portal/surveys/${encodeURIComponent(summary.oldestPendingSurveyId!)}`}
			className="group flex min-w-0 items-center gap-3 rounded-xl bg-secondary px-4 py-3 text-secondary-foreground transition-colors hover:bg-secondary/80 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
		>
			<span className="grid size-10 shrink-0 place-items-center rounded-full bg-card text-accent">
				<MessageSquare className="size-5" aria-hidden />
			</span>
			<span className="min-w-0 flex-1">
				<span className="block font-semibold">
					{pendingForms === 1 ? "A feedback form is waiting for you" : `${pendingForms} feedback forms are waiting for you`}
				</span>
				<span className="block text-sm text-secondary-foreground/80">Answer while the event is fresh.</span>
			</span>
			<span className="inline-flex shrink-0 items-center gap-1 text-sm font-semibold">
				Answer
				<ArrowRight className="size-4 transition-transform group-hover:translate-x-0.5" aria-hidden />
			</span>
		</Link>
	);
}

export async function HomeEventsSection({ eventsPromise, now, todayIso }: { eventsPromise: Promise<EventRecord[]>; now: Date; todayIso: string }) {
	const scanEvents = await eventsPromise;
	const upcomingEvents = scanEvents.filter((event) => event.status === "approved" && (event.endsAt ?? event.startsAt) >= now).slice(0, 3);
	const happeningToday = upcomingEvents.some((event) => toLocalDate(event.startsAt) <= todayIso);

	return (
		<section aria-labelledby="home-events" className="min-w-0 rounded-lg border bg-card shadow-sm">
			<div className="flex items-center justify-between gap-3 p-5 pb-2">
				<h2 id="home-events" className="text-base font-semibold">Upcoming events</h2>
				<SeeAll href="/portal/calendar">Calendar</SeeAll>
			</div>
			{upcomingEvents.length ? (
				<ul className="divide-y divide-border px-2 pb-2">
					{upcomingEvents.map((event) => {
						const isToday = toLocalDate(event.startsAt) <= todayIso;
						return (
							<li key={event.id}>
								<Link
									href={`/portal/calendar/${event.id}`}
									className="group flex min-w-0 items-center gap-3 rounded-md px-3 py-3 transition-colors hover:bg-secondary/40 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
								>
									<DateTile date={event.startsAt} today={isToday} />
									<span className="min-w-0 flex-1">
										<span className="block font-medium [overflow-wrap:anywhere] group-hover:underline">{event.title}</span>
										<span className="mt-0.5 block text-sm text-muted-foreground [overflow-wrap:anywhere]">
											{isToday ? "Today" : formatUtc8Day(event.startsAt, now)} · {formatUtc8Time(event.startsAt)}
											{event.place ? ` · ${event.place}` : ""}
										</span>
									</span>
									<ArrowRight className="size-4 shrink-0 text-muted-foreground" aria-hidden />
								</Link>
							</li>
						);
					})}
				</ul>
			) : (
				<p className="px-5 pb-5 pt-1 text-sm text-muted-foreground">Nothing coming up yet. Approved events show here and on Calendar.</p>
			)}
			{happeningToday ? (
				<div className="border-t border-border px-5 py-3">
					<Link
						href="/portal/profile?code=1#check-in"
						className="inline-flex min-h-11 items-center gap-2 rounded-md text-sm font-semibold text-accent underline-offset-4 hover:underline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
					>
						<QrCode className="size-4" aria-hidden />
						Show my check-in code
					</Link>
				</div>
			) : null}
		</section>
	);
}

export async function RetentionSection({ summaryPromise }: { summaryPromise: Promise<OverviewSummary> }) {
	const summary = await summaryPromise;
	return (
		<Card>
			<CardHeader>
				<CardTitle>Retention path</CardTitle>
				<CardDescription>{summary.retention?.termName ?? "No school year running"}</CardDescription>
			</CardHeader>
			<CardContent>
				<RetentionProgress retention={summary.retention} />
			</CardContent>
		</Card>
	);
}

export async function LiveScanPanels({
	dataPromise,
	canUndoScans,
}: {
	dataPromise: Promise<{ liveScanEvents: EventRecord[]; currentTerm: TermOption | undefined }>;
	canUndoScans: boolean;
}) {
	const { liveScanEvents, currentTerm } = await dataPromise;
	return currentTerm
		? liveScanEvents.map((event) => (
				<EventScanPanel
					key={event.id}
					eventId={event.id}
					eventTitle={event.title}
					termId={currentTerm.id}
					closesAt={event.endsAt!}
					scannedCount={event.scannedCount}
					canUndo={canUndoScans}
				/>
			))
		: null;
}

export async function AnnouncementsSection({ itemsPromise, now }: { itemsPromise: Promise<AnnouncementFeedItem[]>; now: Date }) {
	const announcements = await itemsPromise;
	return (
		<section aria-labelledby="home-announcements" className="min-w-0 rounded-lg border bg-card shadow-sm">
			<div className="flex items-center justify-between gap-3 p-5 pb-2">
				<h2 id="home-announcements" className="text-base font-semibold">Announcements</h2>
				<SeeAll href="/portal/announcements">See all</SeeAll>
			</div>
			{announcements.length === 0 ? (
				<p className="px-5 pb-5 pt-1 text-sm text-muted-foreground">No announcements right now.</p>
			) : (
				<ul className="divide-y divide-border px-2 pb-2">
					{announcements.map((item) => (
						<li key={item.id}>
							<Link
								href={`/portal/announcements#${item.id}`}
								className="flex min-w-0 items-start gap-3 rounded-md px-3 py-3 transition-colors hover:bg-secondary/40 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
							>
								<span className={item.unread ? "mt-2 size-2 shrink-0 rounded-full bg-[#4986AC]" : "mt-2 size-2 shrink-0"} aria-hidden />
								<span className="min-w-0 flex-1">
									<span className="flex min-w-0 items-baseline justify-between gap-3">
										<span className={`min-w-0 text-sm [overflow-wrap:anywhere] ${item.unread ? "font-semibold" : "font-medium"}`}>{item.title}</span>
										<span className="shrink-0 text-xs text-muted-foreground">{formatUtc8Day(item.createdAt, now)}</span>
									</span>
									<span className="mt-0.5 line-clamp-1 text-sm text-muted-foreground [overflow-wrap:anywhere]">{item.body}</span>
									{item.unread ? <span className="sr-only">Unread.</span> : null}
								</span>
							</Link>
						</li>
					))}
				</ul>
			)}
		</section>
	);
}

export async function NewLibrarySection({ itemsPromise }: { itemsPromise: Promise<LibraryCard[]> }) {
	const libraryItems = await itemsPromise;
	return (
		<section aria-labelledby="home-library" className="min-w-0 rounded-lg border bg-card shadow-sm">
			<div className="flex items-center justify-between gap-3 p-5 pb-2">
				<h2 id="home-library" className="text-base font-semibold">New in the library</h2>
				<SeeAll href="/portal/library">Browse</SeeAll>
			</div>
			{libraryItems.length === 0 ? (
				<p className="px-5 pb-5 pt-1 text-sm text-muted-foreground">No library items yet.</p>
			) : (
				<ul className="divide-y divide-border px-2 pb-2">
					{libraryItems.map((item) => (
						<li key={item.id}>
							<Link
								href={`/portal/library/${item.id}`}
								className="flex min-w-0 items-start gap-3 rounded-md px-3 py-3 transition-colors hover:bg-secondary/40 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
							>
								<BookOpen className="mt-0.5 size-4 shrink-0 text-accent" aria-hidden />
								<span className="min-w-0 flex-1">
									<span className="block text-sm font-medium [overflow-wrap:anywhere]">{item.title}</span>
									<span className="mt-0.5 block text-xs text-muted-foreground [overflow-wrap:anywhere]">
										{[KIND_LABELS[item.kind], item.authorsJson.map((author) => author.name).join(", ")].filter(Boolean).join(" · ")}
									</span>
								</span>
							</Link>
						</li>
					))}
				</ul>
			)}
		</section>
	);
}

function SeeAll({ href, children }: { href: string; children: React.ReactNode }) {
	return (
		<Link href={href} className="inline-flex min-h-11 items-center gap-1 rounded-md text-sm font-medium text-accent underline-offset-4 hover:underline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring">
			{children}
			<ArrowRight className="size-3.5" aria-hidden />
		</Link>
	);
}
