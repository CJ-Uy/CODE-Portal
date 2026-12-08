import { Suspense } from "react";
import { redirect } from "next/navigation";
import { signInPath } from "@/server/auth/sign-in";
import { getRepositories } from "@/db";
import { PageHeader } from "@/components/portal/page-header";
import {
	AnnouncementsSection,
	HomeEventsSection,
	HomeSectionSkeleton,
	LiveScanPanels,
	NewLibrarySection,
	PendingFormNotice,
	RetentionSection,
	RetentionSectionSkeleton,
} from "@/components/portal/home-overview-sections";
import { toLocalDate } from "@/lib/date-slots";
import { getActor } from "@/server/auth/actor";
import { getAppConfig } from "@/server/env";
import { getFeatureFlags } from "@/server/features";
import { CHECKIN_LEAD_MS } from "@/db/repositories/events";
import type { OverviewSummary } from "@/db/repositories/overview";
import type { EventRecord } from "@/db/repositories/events";
import type { TermOption } from "@/db/repositories/retention";

export const dynamic = "force-dynamic";

const EMPTY_SUMMARY: OverviewSummary = {
	retention: null,
	pendingSurveys: 0,
	oldestPendingSurveyId: null,
	upcomingEvents: 0,
	linkClicks: 0,
};

export default async function PortalOverviewPage() {
	const actor = await getActor();
	if (!actor) redirect(await signInPath());

	const flags = getFeatureFlags();
	const repositoriesPromise = getRepositories();
	const now = new Date();
	// Start independent reads together, then let each dashboard section suspend on
	// its own result so one slow repository does not delay the rest of the page.
	const summaryPromise = repositoriesPromise.then((repositories) =>
		repositories.overview.getSummary(actor, now).catch(() => EMPTY_SUMMARY),
	);
	const eventsPromise = repositoriesPromise.then((repositories) =>
		repositories.events.listHomeEvents(actor, now).catch(() => []),
	);
	const announcementsPromise = flags.announcements
		? repositoriesPromise.then((repositories) => repositories.announcements.listForMember(actor, { limit: 3 }).catch(() => []))
		: Promise.resolve([]);
	const libraryPromise = flags.library
		? repositoriesPromise
				.then((repositories) => repositories.library.search(actor, { sort: "newest", limit: 3 }))
				.then((result) => result.cards)
				.catch(() => [])
		: Promise.resolve([]);
	const liveScanDataPromise: Promise<{ liveScanEvents: EventRecord[]; currentTerm: TermOption | undefined }> = eventsPromise.then(
		async (scanEvents) => {
			const liveScanEvents = scanEvents.filter(
				(event) =>
					event.myRole === "scanner" &&
					event.endsAt !== null &&
					now.getTime() >= event.startsAt.getTime() - CHECKIN_LEAD_MS &&
					now.getTime() <= event.endsAt.getTime(),
			);
			const terms = liveScanEvents.length > 0
				? await repositoriesPromise.then((repositories) => repositories.retention.listTerms(actor, now).catch(() => []))
				: [];
			return { liveScanEvents, currentTerm: terms.find((term) => term.isCurrent) };
		},
	);
	const canUndoScans = getAppConfig().APP_ENV !== "shared";
	const today = new Intl.DateTimeFormat("en", {
		weekday: "long",
		month: "long",
		day: "numeric",
		timeZone: "Asia/Manila",
	}).format(now);
	const todayIso = toLocalDate(now);

	return (
		<div className="grid min-w-0 grid-cols-1 gap-6">
			<PageHeader title="Home" description={today} />

			{/* A member who signed in from a feedback email lands here, so the waiting form is the first thing they see. */}
			<Suspense fallback={null}>
				<PendingFormNotice summaryPromise={summaryPromise} surveysEnabled={flags.surveys} />
			</Suspense>

			<div className={flags.retention ? "grid min-w-0 grid-cols-1 items-start gap-6 lg:grid-cols-[minmax(0,1.4fr)_minmax(0,1fr)]" : "grid min-w-0 grid-cols-1 gap-6"}>
				<Suspense fallback={<HomeSectionSkeleton rows={3} />}>
					<HomeEventsSection eventsPromise={eventsPromise} now={now} todayIso={todayIso} />
				</Suspense>
				{flags.retention ? (
					<Suspense fallback={<RetentionSectionSkeleton />}>
						<RetentionSection summaryPromise={summaryPromise} />
					</Suspense>
				) : null}
			</div>

			<Suspense fallback={null}>
				<LiveScanPanels dataPromise={liveScanDataPromise} canUndoScans={canUndoScans} />
			</Suspense>

			{flags.announcements || flags.library ? (
				<div className={flags.library && flags.announcements ? "grid min-w-0 grid-cols-1 items-start gap-6 lg:grid-cols-[minmax(0,1.4fr)_minmax(0,1fr)]" : "grid min-w-0 grid-cols-1 gap-6"}>
					{flags.announcements ? (
						<Suspense fallback={<HomeSectionSkeleton rows={2} />}>
							<AnnouncementsSection itemsPromise={announcementsPromise} now={now} />
						</Suspense>
					) : null}
					{flags.library ? (
						<Suspense fallback={<HomeSectionSkeleton rows={2} />}>
							<NewLibrarySection itemsPromise={libraryPromise} />
						</Suspense>
					) : null}
				</div>
			) : null}
		</div>
	);
}
