import { Suspense, type ReactNode } from "react";
import Link from "next/link";
import { redirect } from "next/navigation";
import { ArrowRight, BookOpen, CalendarDays, MessageSquare, QrCode } from "lucide-react";
import { getRepositories } from "@/db";
import type { EventRecord } from "@/db/repositories/events";
import type { MemberOverviewFocus } from "@/db/repositories/overview";
import { EventScanPanel } from "@/components/event-scan-panel";
import { Button } from "@/components/codeponents/button";
import { Badge } from "@/components/codeponents/badge";
import { formatTimeRange } from "@/components/codeponents/event-list-item";
import { Card, CardContent, CardDescription, CardTitle } from "@/components/codeponents/card";
import { EmptyState, EmptyStateAction, EmptyStateDescription, EmptyStateIcon, EmptyStateTitle } from "@/components/codeponents/empty-state";
import { Item, ItemActions, ItemContent, ItemDescription, ItemMedia, ItemTitle } from "@/components/codeponents/item";
import { Skeleton } from "@/components/codeponents/skeleton";
import { RetentionProgress } from "@/components/portal/overview-metrics";
import { DateTile } from "@/components/portal/date-tile";
import { PortalPage, PortalSectionHeading } from "@/components/portal/page-layout";
import { PageHeader } from "@/components/portal/page-header";
import { formatUtc8Day, toLocalDate } from "@/lib/date-slots";
import { KIND_LABELS } from "@/lib/library/taxonomy";
import { formatPoints } from "@/lib/points";
import { getActor } from "@/server/auth/actor";
import { getAppConfig } from "@/server/env";
import { getFeatureFlags } from "@/server/features";
import { signInPath } from "@/server/auth/sign-in";
import { CHECKIN_LEAD_MS } from "@/db/repositories/events";

export const dynamic = "force-dynamic";

type PortalRepositories = Awaited<ReturnType<typeof getRepositories>>;
type AnnouncementList = Awaited<ReturnType<PortalRepositories["announcements"]["listForMember"]>>;
type LibrarySearch = Awaited<ReturnType<PortalRepositories["library"]["search"]>>;

export default async function PortalOverviewPage({ searchParams }: { searchParams: Promise<{ demo?: string | string[] }> }) {
	const actor = await getActor();
	if (!actor) redirect(await signInPath());
	const params = await searchParams;
	const localDemoRequested = Array.isArray(params.demo) ? params.demo.includes("1") : params.demo === "1";
	const demoMode = process.env.NODE_ENV === "development" && localDemoRequested;

	const flags = getFeatureFlags();
	const showSurveys = demoMode || flags.surveys;
	const showRetention = demoMode || flags.retention;
	const showAnnouncements = demoMode || flags.announcements;
	const showLibrary = demoMode || flags.library;
	const appConfig = getAppConfig();
	const now = new Date();
	const today = new Intl.DateTimeFormat("en", {
		weekday: "long",
		month: "long",
		day: "numeric",
		timeZone: "Asia/Manila",
	}).format(now);

	// The demo query is a local visual fixture only. It skips repository reads and never writes data.
	const demo = demoMode ? (await import("@/dev/portal-home-demo")).makePortalHomeDemo(now) : null;
	const repositories = demo ? null : await getRepositories();
	const todayIso = toLocalDate(now);
	const canUndoScans = appConfig.APP_ENV !== "shared";

	// Start independent reads together, then let each section reveal as soon as its own data is ready.
	const summaryPromise: Promise<MemberOverviewFocus | null> = demo
		? Promise.resolve(demo.summary)
		: repositories!.overview
				.getMemberFocus(actor, { now, retention: flags.retention, surveys: flags.surveys })
				.catch(() => null);
	const eventsPromise: Promise<EventRecord[] | null> = demo
		? Promise.resolve(demo.events)
		: repositories!.events.listUpcomingPublished(actor, { limit: 3, now }).catch(() => null);
	const termsPromise: ReturnType<PortalRepositories["retention"]["listTerms"]> = demo
		? Promise.resolve(demo.terms)
		: repositories!.retention.listTerms(actor).catch(() => []);
	const announcementsPromise: Promise<AnnouncementList | null> = demo
		? Promise.resolve(demo.announcements)
		: showAnnouncements
			? repositories!.announcements.listForMember(actor, { limit: 2 }).catch(() => null)
		: Promise.resolve([]);
	const libraryPromise: Promise<LibrarySearch["cards"] | null> = demo
		? Promise.resolve(demo.libraryCards)
		: showLibrary
			? repositories!.library.search(actor, { sort: "newest", limit: 2 }).then((result) => result.cards).catch(() => null)
		: Promise.resolve([]);

	return (
		<PortalPage className="gap-8">
			<PageHeader
				title="Home"
				description={today}
				actions={demoMode ? (
					<div role="status" className="flex items-center gap-2">
						<Badge tone="info" appearance="minimal">Read-only sample data</Badge>
						<Button asChild variant="link" size="sm" className="h-auto min-h-9 px-0">
							<Link href="/portal">Exit preview</Link>
						</Button>
					</div>
				) : undefined}
			/>

			<div className={`grid min-w-0 items-start gap-6 ${showRetention ? "min-[900px]:grid-cols-[minmax(0,1.6fr)_minmax(18rem,0.8fr)]" : "grid-cols-1"}`}>
				<Suspense fallback={<SectionSkeleton kind="events" />}>
					<UpcomingEventsSection
						eventsPromise={eventsPromise}
						summaryPromise={summaryPromise}
						termsPromise={termsPromise}
						now={now}
						todayIso={todayIso}
						canUndoScans={canUndoScans}
						demoMode={demoMode}
						showSurveys={showSurveys}
					/>
				</Suspense>
				{showRetention ? (
					<Suspense fallback={<SectionSkeleton kind="retention" />}>
						<RetentionSection summaryPromise={summaryPromise} />
					</Suspense>
				) : null}
			</div>

			{showAnnouncements || showLibrary ? (
				<section aria-labelledby="home-from-code" className="grid min-w-0 content-start gap-3">
					<PortalSectionHeading id="home-from-code" title="From CODE" />
					<div className={`grid min-w-0 items-start gap-5 ${showAnnouncements && showLibrary ? "min-[900px]:grid-cols-[minmax(0,1.2fr)_minmax(16rem,0.8fr)]" : "grid-cols-1"}`}>
						{showAnnouncements ? (
							<Suspense fallback={<SectionSkeleton kind="announcements" />}>
								<AnnouncementsSection itemsPromise={announcementsPromise} now={now} demoMode={demoMode} />
							</Suspense>
						) : null}
						{showLibrary ? (
							<Suspense fallback={<SectionSkeleton kind="library" />}>
								<LibrarySection itemsPromise={libraryPromise} demoMode={demoMode} />
							</Suspense>
						) : null}
					</div>
				</section>
			) : null}
		</PortalPage>
	);
}

async function UpcomingEventsSection({
	eventsPromise,
	summaryPromise,
	termsPromise,
	now,
	todayIso,
	canUndoScans,
	demoMode,
	showSurveys,
}: {
	eventsPromise: Promise<EventRecord[] | null>;
	summaryPromise: Promise<MemberOverviewFocus | null>;
	termsPromise: ReturnType<PortalRepositories["retention"]["listTerms"]>;
	now: Date;
	todayIso: string;
	canUndoScans: boolean;
	demoMode: boolean;
	showSurveys: boolean;
}) {
	const loadedEvents = await eventsPromise;
	const events = loadedEvents ?? [];
	const liveScannerEvents = events.filter(
		(event) =>
			event.myRole === "scanner" &&
			event.endsAt !== null &&
			now.getTime() >= event.startsAt.getTime() - CHECKIN_LEAD_MS &&
			now.getTime() <= event.endsAt.getTime(),
	);
	const terms = liveScannerEvents.length ? await termsPromise : [];
	const currentTerm = terms.find((term) => term.isCurrent);
	const activeScannerEventIds = new Set(currentTerm ? liveScannerEvents.map((event) => event.id) : []);
	const visibleEvents = events
		.filter((event) => !activeScannerEventIds.has(event.id))
		.sort((a, b) => a.startsAt.getTime() - b.startsAt.getTime());
	const [nextEvent, ...laterEvents] = visibleEvents;
	const checkInEvent = demoMode ? undefined : visibleEvents.find((event) => {
		const lastDay = toLocalDate(event.endsAt ?? event.startsAt);
		return toLocalDate(event.startsAt) <= todayIso && lastDay >= todayIso && (!event.endsAt || event.endsAt >= now);
	});
	const scannerPanels = currentTerm
		? liveScannerEvents.map((event) => (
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
	return (
		<>
			{scannerPanels}
			<section aria-labelledby="home-events" className="grid min-w-0 content-start gap-3">
				<PortalSectionHeading
					id="home-events"
					title="Upcoming events"
					action={visibleEvents.length ? <SeeAll href="/portal/calendar">Open calendar</SeeAll> : undefined}
				/>
				<div className="grid min-w-0 gap-0">
					<Card className="min-w-0 overflow-hidden">
						{loadedEvents === null ? (
							<CardContent>
								<p role="status" className="text-code-body leading-6 text-code-muted">Upcoming events are unavailable right now. Refresh to try again.</p>
							</CardContent>
						) : nextEvent ? (
							<>
								<div className="grid min-w-0 grid-cols-[4rem_minmax(0,1fr)] items-start gap-3 bg-code-accent-soft/40 p-4 sm:gap-4 sm:p-5">
									<DateTile date={nextEvent.startsAt} featured />
									<div className="grid min-w-0 content-start gap-2">
										<div className="flex min-w-0 flex-wrap items-center gap-x-2 gap-y-1 text-sm leading-5 text-code-muted">
											<time dateTime={nextEvent.startsAt.toISOString()}>{formatUtc8Day(nextEvent.startsAt, now)}</time>
											<span aria-hidden="true">·</span>
											<time dateTime={nextEvent.startsAt.toISOString()}>
												{nextEvent.allDay ? "All day" : formatTimeRange(nextEvent.startsAt, nextEvent.endsAt ?? undefined, "en-PH", "Asia/Manila")}
											</time>
										</div>
										<CardTitle className="font-heading text-lg leading-snug font-normal tracking-normal overflow-visible whitespace-normal [overflow-wrap:anywhere]">{nextEvent.title}</CardTitle>
										<CardDescription className="font-sans text-[15px] leading-5 overflow-visible whitespace-normal [overflow-wrap:anywhere]">
											{[eventTypeLabel(nextEvent.type), nextEvent.place].filter(Boolean).join(" · ")}
										</CardDescription>
										{nextEvent.description ? <p className="font-sans text-[15px] leading-5 text-code-muted [overflow-wrap:anywhere]">{nextEvent.description}</p> : null}
										{!demoMode || checkInEvent?.id === nextEvent.id ? (
											<div className="flex min-w-0 flex-wrap items-center gap-2 pt-1">
												{!demoMode ? (
													<Button asChild variant="link" size="sm" className="h-auto min-h-10 px-0">
														<Link href={`/portal/calendar/${encodeURIComponent(nextEvent.id)}`}>Event details <ArrowRight aria-hidden="true" /></Link>
													</Button>
												) : null}
												{!demoMode && checkInEvent?.id === nextEvent.id ? (
													<Button asChild size="sm">
														<Link href="/portal/profile?code=1#check-in"><QrCode aria-hidden="true" />Check in</Link>
													</Button>
													) : null}
											</div>
										) : null}
									</div>
								</div>
								{laterEvents.length ? (
									<ul className="min-w-0 divide-y divide-code-line/30 px-2 py-1 sm:px-3">
										{laterEvents.map((event) => {
											const showCheckIn = !demoMode && checkInEvent?.id === event.id;
											const eventHref = `/portal/calendar/${encodeURIComponent(event.id)}`;
							const timeLabel = event.allDay
								? "All day"
								: formatTimeRange(event.startsAt, event.endsAt ?? undefined, "en-PH", "Asia/Manila");
							const eventDetails = (
								<>
									<div className="grid w-[4.75rem] shrink-0 content-start gap-0.5 pt-0.5 max-[380px]:w-full max-[380px]:grid-cols-[max-content_max-content] max-[380px]:gap-x-2 max-[380px]:gap-y-0 max-[380px]:pt-0">
										<time dateTime={event.startsAt.toISOString()} className="font-sans text-sm leading-5 font-medium tabular-nums text-code-muted">{timeLabel}</time>
										<time dateTime={event.startsAt.toISOString()} className="font-sans text-sm leading-5 text-code-muted">{formatUtc8Day(event.startsAt, now)}</time>
									</div>
									<ItemContent className="gap-0.5">
										<ItemTitle className="font-heading text-lg leading-snug font-normal tracking-normal overflow-visible whitespace-normal [overflow-wrap:anywhere]">{event.title}</ItemTitle>
										<ItemDescription className="font-sans text-sm leading-5 whitespace-normal [overflow-wrap:anywhere]">
											{[eventTypeLabel(event.type), event.place].filter(Boolean).join(" · ")}
										</ItemDescription>
										{event.description ? <ItemDescription className="font-sans text-[15px] leading-5 whitespace-normal [overflow-wrap:anywhere]">{event.description}</ItemDescription> : null}
									</ItemContent>
								</>
							);
											return (
												<li key={event.id}>
													<div className={`grid min-w-0 gap-1 ${showCheckIn ? "sm:grid-cols-[minmax(0,1fr)_auto] sm:items-center" : "grid-cols-1"}`}>
										{demoMode ? (
											<Item size="sm" className="items-start rounded-none px-3 py-3 max-[380px]:flex-col max-[380px]:items-stretch">{eventDetails}</Item>
										) : (
											<Item asChild interactive size="sm" className="items-start rounded-none px-3 py-3 max-[380px]:flex-col max-[380px]:items-stretch">
												<Link href={eventHref}>{eventDetails}</Link>
											</Item>
										)}
														{showCheckIn ? (
															<Button asChild variant="secondary" size="sm" className="min-h-11 justify-self-start sm:justify-self-auto">
																<Link href="/portal/profile?code=1#check-in"><QrCode aria-hidden="true" />Check in</Link>
															</Button>
														) : null}
													</div>
												</li>
											);
										})}
									</ul>
								) : null}
							</>
						) : activeScannerEventIds.size ? (
							<CardContent className="py-4">
								<p className="text-sm leading-5 text-code-muted">Your active check-in is shown above. Other dates are on the calendar.</p>
							</CardContent>
						) : (
							<EmptyState className="min-h-40 gap-1 px-5 py-7">
								<EmptyStateIcon><CalendarDays /></EmptyStateIcon>
								<EmptyStateTitle>No upcoming events</EmptyStateTitle>
								<EmptyStateDescription>Approved events will show up here when they are scheduled.</EmptyStateDescription>
								<EmptyStateAction><SeeAll href="/portal/calendar">Browse calendar</SeeAll></EmptyStateAction>
							</EmptyState>
						)}
					</Card>
					{showSurveys ? (
						<Suspense fallback={<SurveyActionSkeleton />}>
							<PendingSurveyAction summaryPromise={summaryPromise} demoMode={demoMode} />
						</Suspense>
					) : null}
				</div>
			</section>
		</>
	);
}

async function RetentionSection({ summaryPromise }: { summaryPromise: Promise<MemberOverviewFocus | null> }) {
	const summary = await summaryPromise;
	return (
		<section aria-labelledby="home-retention" className="grid min-w-0 content-start gap-3">
			<PortalSectionHeading
				id="home-retention"
				title="Membership progress"
				action={summary?.retention?.termName ? <span className="text-sm text-code-muted">{summary.retention.termName}</span> : undefined}
			/>
			<Card className="min-w-0">
				<CardContent className="p-4 sm:p-5">
					{summary
						? <RetentionProgress retention={summary.retention} />
						: <p role="status" className="text-code-body leading-6 text-code-muted">Retention progress is unavailable right now. Refresh to try again.</p>}
				</CardContent>
			</Card>
		</section>
	);
}

async function PendingSurveyAction({ summaryPromise, demoMode }: { summaryPromise: Promise<MemberOverviewFocus | null>; demoMode: boolean }) {
	const summary = await summaryPromise;
	if (!summary) {
		return (
			<Item role="status" size="sm" className="mt-3 items-start rounded-lg border border-code-line/35 bg-code-surface px-3 py-3">
				<ItemMedia className="text-code-accent"><MessageSquare className="size-4" aria-hidden /></ItemMedia>
				<ItemContent>
					<ItemTitle className="whitespace-normal">Feedback forms are unavailable</ItemTitle>
					<ItemDescription>Refresh to try again.</ItemDescription>
				</ItemContent>
			</Item>
		);
	}
	const pending = summary.oldestPendingSurveyId ? summary.pendingSurveys : 0;
	if (!pending || !summary.oldestPendingSurveyId) return null;
	const pendingRetentionPoints = summary.retention?.progress.parts.reduce(
		(total, part) => total + part.slots.reduce((partTotal, slot) => partTotal + slot.pending, 0),
		0,
	) ?? 0;
	const feedbackDescription = pendingRetentionPoints > 0
		? demoMode
			? `Example only. No answers are collected. Could unlock +${formatPoints(pendingRetentionPoints)} retention ${pendingRetentionPoints === 1 ? "point" : "points"}.`
			: `Open forms can unlock up to +${formatPoints(pendingRetentionPoints)} retention ${pendingRetentionPoints === 1 ? "point" : "points"}.`
		: demoMode
			? "Example feedback form. Answers are not collected."
			: "Answer while the event is fresh.";
	const content = (
		<>
			<ItemMedia className="text-code-accent"><MessageSquare className="size-5" aria-hidden /></ItemMedia>
			<ItemContent>
				<ItemTitle className="overflow-visible whitespace-normal [overflow-wrap:anywhere]">
					{pending === 1 ? "A feedback form is waiting for you" : `${pending} feedback forms are waiting for you`}
				</ItemTitle>
				<ItemDescription>{feedbackDescription}</ItemDescription>
			</ItemContent>
			{demoMode ? null : (
				<ItemActions>
					<span className="inline-flex items-center gap-1 text-sm font-medium">Answer <ArrowRight className="size-4" aria-hidden /></span>
				</ItemActions>
			)}
		</>
	);
	return demoMode ? (
		<Item size="sm" className="mt-3 items-start rounded-lg border border-code-line/35 bg-code-surface px-3 py-3">{content}</Item>
	) : (
		<Item asChild interactive size="sm" className="mt-3 items-start rounded-lg border border-code-line/35 bg-code-surface px-3 py-3">
			<Link href={`/portal/surveys/${encodeURIComponent(summary.oldestPendingSurveyId)}`}>{content}</Link>
		</Item>
	);
}

async function AnnouncementsSection({ itemsPromise, now, demoMode }: { itemsPromise: Promise<AnnouncementList | null>; now: Date; demoMode: boolean }) {
	const items = await itemsPromise;
	return (
		<section aria-labelledby="home-announcements" className="grid min-w-0 content-start gap-2">
			<div className="flex min-h-10 min-w-0 flex-wrap items-center justify-between gap-2">
				<h3 id="home-announcements" className="font-heading font-normal text-code-group leading-7 tracking-normal text-code-ink text-balance">Announcements</h3>
				<SeeAll href="/portal/announcements">See all</SeeAll>
			</div>
			{items === null ? (
				<p role="status" className="py-3 text-code-body leading-6 text-code-muted">Announcements are unavailable right now. Refresh to try again.</p>
			) : items.length ? (
				<ul className="min-w-0 divide-y divide-code-line/35">
					{items.slice(0, 2).map((item) => {
						const content = (
							<>
								<ItemContent className="gap-1">
									<ItemDescription>
										<time dateTime={item.createdAt.toISOString()}>{formatUtc8Day(item.createdAt, now)}</time>
									</ItemDescription>
									<ItemTitle className="overflow-visible whitespace-normal [overflow-wrap:anywhere]">
										<span className="flex min-w-0 flex-wrap items-center gap-x-2 gap-y-1">
											<span>{item.title}</span>
																	{item.unread ? <Badge tone="info" appearance="minimal">New<span className="sr-only"> announcement</span></Badge> : null}
										</span>
									</ItemTitle>
									<ItemDescription className="text-sm leading-5 [overflow-wrap:anywhere]">{item.body}</ItemDescription>
								</ItemContent>
								{demoMode ? null : <ItemActions><ArrowRight className="size-4 text-code-muted" aria-hidden="true" /></ItemActions>}
							</>
						);
						return (
							<li key={item.id}>
								{demoMode ? (
									<Item className="items-start rounded-none px-1 py-3">{content}</Item>
								) : (
									<Item asChild interactive className="items-start rounded-none px-1 py-3">
										<Link href={`/portal/announcements#${encodeURIComponent(item.id)}`}>{content}</Link>
									</Item>
								)}
							</li>
						);
					})}
				</ul>
			) : (
				<p className="py-3 text-sm leading-5 text-code-muted">No new announcements right now.</p>
			)}
		</section>
	);
}

async function LibrarySection({ itemsPromise, demoMode }: { itemsPromise: Promise<LibrarySearch["cards"] | null>; demoMode: boolean }) {
	const items = await itemsPromise;
	return (
		<section aria-labelledby="home-library" className="grid min-w-0 content-start gap-2">
			<div className="flex min-h-10 min-w-0 flex-wrap items-center justify-between gap-2">
				<h3 id="home-library" className="font-heading font-normal text-code-group leading-7 tracking-normal text-code-ink text-balance">New in the library</h3>
				<SeeAll href="/portal/library">Browse</SeeAll>
			</div>
			{items === null ? (
				<p role="status" className="py-3 text-code-body leading-6 text-code-muted">Library resources are unavailable right now. Refresh to try again.</p>
			) : items.length ? (
				<ul className="min-w-0 divide-y divide-code-line/35">
					{items.slice(0, 2).map((item) => {
						const content = (
							<>
								<ItemMedia className="rounded-lg bg-secondary/60 text-accent"><BookOpen className="size-4" aria-hidden /></ItemMedia>
								<ItemContent>
									<ItemTitle className="overflow-visible whitespace-normal font-normal [overflow-wrap:anywhere]">{item.title}</ItemTitle>
									{item.dek ? <ItemDescription className="line-clamp-2 text-sm leading-5 [overflow-wrap:anywhere]">{item.dek}</ItemDescription> : null}
									<ItemDescription className="text-xs leading-4 [overflow-wrap:anywhere]">
										{[KIND_LABELS[item.kind], item.authorsJson.map((author) => author.name).join(", ")].filter(Boolean).join(" · ")}
									</ItemDescription>
								</ItemContent>
								{!demoMode ? <ItemActions><ArrowRight className="size-4 text-muted-foreground" aria-hidden /></ItemActions> : null}
							</>
						);
						return (
							<li key={item.id}>
								{demoMode ? (
									<Item className="rounded-none px-1 py-3">{content}</Item>
								) : (
									<Item asChild interactive className="rounded-none px-1 py-3">
										<Link href={`/portal/library/${encodeURIComponent(item.id)}`}>{content}</Link>
									</Item>
								)}
						</li>
						);
					})}
				</ul>
			) : (
				<EmptyState className="min-h-28 gap-1 px-0 py-4 text-left">
					<EmptyStateTitle>No new resources</EmptyStateTitle>
					<EmptyStateDescription>New resources will show up here when they are published.</EmptyStateDescription>
				</EmptyState>
			)}
		</section>
	);
}

function SectionSkeleton({ kind }: { kind: "events" | "retention" | "announcements" | "library" }) {
	if (kind === "retention") {
		return (
			<section aria-hidden="true" className="grid min-w-0 content-start gap-3">
				<div className="flex min-h-10 flex-wrap items-center justify-between gap-2">
					<Skeleton className="h-6 w-36" />
					<Skeleton className="h-4 w-28" />
				</div>
				<Card className="min-w-0">
					<CardContent className="p-4 sm:p-5">
						<div className="grid gap-4">
							<div className="grid gap-2">
								<div className="flex items-center justify-between gap-3">
									<Skeleton className="h-5 w-40 max-w-full" />
									<Skeleton className="h-6 w-16 rounded-md" />
								</div>
								<Skeleton className="h-2 w-full rounded-full" />
								<Skeleton className="h-4 w-4/5 max-w-full" />
							</div>
							<div className="grid divide-y divide-code-line/35">
								{Array.from({ length: 3 }, (_, index) => (
									<div key={index} className="grid gap-2 py-3 first:pt-0 last:pb-0">
										<div className="flex items-center justify-between gap-3">
											<Skeleton className="h-4 w-28" />
											<Skeleton className="h-4 w-10" />
										</div>
										<div className="flex gap-2"><Skeleton className="h-6 w-24 rounded-md" /><Skeleton className="h-6 w-20 rounded-md" /></div>
									</div>
								))}
							</div>
							<Skeleton className="h-4 w-36" />
						</div>
					</CardContent>
				</Card>
			</section>
		);
	}
	if (kind === "events") {
		return (
			<section aria-hidden="true" className="grid min-w-0 content-start gap-3">
				<div className="flex min-h-10 items-center justify-between gap-3">
					<Skeleton className="h-6 w-40" />
					<Skeleton className="h-8 w-24 rounded-md" />
				</div>
				<Card className="min-w-0 overflow-hidden">
					<div className="grid min-h-36 grid-cols-[4rem_minmax(0,1fr)] gap-3 bg-code-accent-soft/40 p-4 sm:gap-4 sm:p-5">
						<Skeleton className="h-[4.5rem] w-16 rounded-xl bg-code-surface" />
						<div className="grid content-start gap-3 pt-1">
							<Skeleton className="h-4 w-36 max-w-full" />
							<Skeleton className="h-6 w-3/4 max-w-full" />
							<Skeleton className="h-4 w-2/3 max-w-full" />
							<Skeleton className="h-4 w-4/5 max-w-full" />
						</div>
					</div>
					<div className="grid divide-y divide-code-line/30 px-2 py-1 sm:px-3">
						{Array.from({ length: 2 }, (_, index) => (
							<div key={index} className="grid min-w-0 grid-cols-1 gap-x-3 gap-y-2 px-2 py-4 min-[381px]:grid-cols-[4.75rem_minmax(0,1fr)]">
								<div className="grid grid-cols-[max-content_max-content] content-start gap-x-2 pt-1 min-[381px]:grid-cols-1 min-[381px]:gap-2"><Skeleton className="h-3 w-16" /><Skeleton className="h-3 w-12" /></div>
								<div className="grid min-w-0 content-start gap-2 pt-1"><Skeleton className="h-4 w-3/4" /><Skeleton className="h-3 w-2/3" /><Skeleton className="h-3 w-4/5" /></div>
							</div>
						))}
					</div>
				</Card>
			</section>
		);
	}
	if (kind === "announcements") {
		return (
			<section aria-hidden="true" className="grid min-w-0 content-start gap-2">
				<div className="flex min-h-10 items-center justify-between gap-3">
					<Skeleton className="h-6 w-36" />
					<Skeleton className="h-8 w-20 rounded-md" />
				</div>
				<div className="grid divide-y divide-code-line/35">
					{Array.from({ length: 2 }, (_, index) => (
						<div key={index} className="grid gap-2 py-4 first:pt-3">
							<Skeleton className="h-3 w-24" />
							<Skeleton className="h-4 w-4/5 max-w-full" />
							<Skeleton className="h-4 w-full" />
						</div>
					))}
				</div>
			</section>
		);
	}
	return (
		<section aria-hidden="true" className="grid min-w-0 content-start gap-3">
			<div className="flex min-h-10 items-center justify-between gap-3">
				<Skeleton className="h-6 w-44" />
				<Skeleton className="h-8 w-24 rounded-md" />
			</div>
			<div className="grid divide-y divide-code-line/35">
				{Array.from({ length: 2 }, (_, index) => (
					<div key={index} className="flex min-h-[6rem] items-center gap-3 px-1 py-3">
						<Skeleton className="size-9 shrink-0 rounded-lg" />
						<div className="grid min-w-0 flex-1 gap-2">
							<Skeleton className="h-4 w-3/4" />
							<Skeleton className="h-3 w-4/5" />
							<Skeleton className="h-3 w-2/5" />
						</div>
						<Skeleton className="size-4 shrink-0" />
					</div>
				))}
			</div>
		</section>
	);
}

function SurveyActionSkeleton() {
	return (
		<div aria-hidden="true">
			<Item size="sm" className="items-start rounded-none border-t border-code-line/35 px-3 py-3">
				<Skeleton className="mt-1 size-4 shrink-0" />
				<div className="grid min-w-0 flex-1 gap-2">
					<Skeleton className="h-4 w-56 max-w-full" />
					<Skeleton className="h-3 w-4/5 max-w-full" />
				</div>
				<Skeleton className="hidden h-4 w-16 shrink-0 sm:block" />
			</Item>
		</div>
	);
}

function SeeAll({ href, children }: { href: string; children: ReactNode }) {
	return (
		<Button asChild variant="link" size="sm" className="h-auto min-h-9 gap-1 px-0 text-code-accent">
			<Link href={href}>
				{children}
				<ArrowRight className="size-3.5" aria-hidden />
			</Link>
		</Button>
	);
}

function eventTypeLabel(type: string): string {
	return type
		.split(/[\s_-]+/)
		.filter(Boolean)
		.map((word) => `${word.charAt(0).toLocaleUpperCase()}${word.slice(1)}`)
		.join(" ");
}
