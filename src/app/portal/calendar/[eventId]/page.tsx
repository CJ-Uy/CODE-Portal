import Link from "next/link";
import { Suspense } from "react";
import { notFound } from "next/navigation";
import { ArrowLeft, CheckCircle2, Users } from "lucide-react";
import { Badge } from "@/components/codeponents/badge";
import { Button } from "@/components/codeponents/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/codeponents/card";
import { Skeleton } from "@/components/codeponents/skeleton";
import { MemberCodeCard } from "@/components/member-code-card";
import { getRepositories } from "@/db";
import type { EventPointAwardRow } from "@/db/repositories/events";
import { allowedEventTypes } from "@/db/repositories/eventTypeRules";
import { formatEventRange } from "@/lib/date-slots";
import { inclusiveEndDate, toIsoDate } from "@/lib/calendar";
import { googleCalendarUrl } from "@/lib/calendar-export";
import { debriefView } from "@/lib/feedback/debrief-input";
import { errorLabel } from "@/lib/feedback/safe-log";
import { getAppConfig } from "@/server/env";
import { EventShareBar } from "./event-share-bar";
import { loadEventTypes } from "@/lib/event-type-load";
import { answerLabel, type EventSignupAnswers, type EventSignupField } from "@/lib/event-signup-form";
import { requireActor } from "@/server/auth/actor";
import { isFeatureEnabled } from "@/server/features";
import { canViewFeedbackArchive } from "@/server/feedback/archive-access";
import { buildAwardEditorRows } from "./award-editor-input";
import { EventManagePanel, type SignupResponseRow } from "./event-manage-panel";
import { EventSignupPanel } from "./event-signup-panel";
import { FeedbackShareNote } from "@/components/feedback-share-note";
import { FeedbackCard } from "./feedback-card";
import { EventPhotos } from "@/components/gallery/event-photos";
import { OrganizerFeedback } from "./organizer-feedback";

export const dynamic = "force-dynamic";

type PortalRepositories = Awaited<ReturnType<typeof getRepositories>>;
type EventDetailRecord = NonNullable<Awaited<ReturnType<PortalRepositories["calendar"]["getEvent"]>>>;
type ManagedEventRecord = NonNullable<Awaited<ReturnType<PortalRepositories["events"]["getById"]>>>;
type SignupRows = SignupResponseRow[];
type EventAwardsLoad = { ok: true; rows: EventPointAwardRow[] } | { ok: false };
type FeedbackShareValue = Awaited<ReturnType<PortalRepositories["retention"]["eventFeedbackShare"]>>;

export default async function EventDetailPage({ params }: { params: Promise<{ eventId: string }> }) {
	const [actor, { eventId }, repositories] = await Promise.all([requireActor(), params, getRepositories()]);
	const managedPromise = repositories.events.getById(actor, eventId).catch(() => null);
	const surveysOn = isFeatureEnabled("surveys");
	const feedbackPromise = surveysOn
		? repositories.surveys.openFeedbackForEvent(actor, eventId).catch(() => null)
		: Promise.resolve(null);
	const awardLoadPromise: Promise<EventAwardsLoad> = repositories.events
		.listAwards(actor, eventId)
		.then((rows) => ({ ok: true as const, rows }))
		.catch(() => ({ ok: false as const }));
	const feedbackSharePromise = awardLoadPromise
		.then((load) => load.ok && load.rows.some((award) => award.pointTypeActive)
			? repositories.retention.eventFeedbackShare(actor, eventId).catch(() => null)
			: null)
		.catch(() => null);
	const event = await repositories.calendar.getEvent(actor, eventId).catch(() => null);
	if (!event) notFound();
	const isPast = inclusiveEndDate(event.startsAt, event.endsAt) < toIsoDate(new Date());
	const signupsPromise: Promise<SignupRows> = managedPromise
		.then((managed) => {
			const canView = event.rsvpResponsesPublic || Boolean(managed && (managed.myRole === "owner" || managed.myRole === "admin" || managed.canModerate));
			return canView ? repositories.events.listSignupResponses(actor, eventId).catch(() => []) : [];
		})
		.catch(() => []);
	// These reads can stream below the event summary instead of holding its first paint.
	const photosLoad = isFeatureEnabled("gallery") ? repositories.gallery.eventItems(actor, eventId).catch(() => []) : Promise.resolve([]);
	const albumLoad = isFeatureEnabled("gallery") && new Date(event.startsAt).getTime() <= new Date().getTime() ? repositories.gallery.eventAlbum(actor, eventId).catch(() => null) : Promise.resolve(null);

	// Share + calendar handoff. Built server-side so the Google URL and .ics agree on the same
	// inclusive end date; a null public_code (row written by an older Worker) just hides the bar.
	const baseUrl = getAppConfig().APP_BASE_URL ?? "https://ateneocode.org";
	const shareLinks = event.publicCode
		? {
				shareUrl: `${baseUrl}/events/${event.publicCode}`,
				icsUrl: `/events/${event.publicCode}/event.ics`,
				googleUrl: googleCalendarUrl(
					{
						title: event.title,
						place: event.place,
						description: event.description,
						startsAt: event.startsAt,
						endsAt: event.endsAt,
						allDay: event.allDay,
						startDate: toIsoDate(event.startsAt),
						endDate: inclusiveEndDate(event.startsAt, event.endsAt),
						uid: `${event.id}@ateneocode.org`,
					},
					`${baseUrl}/events/${event.publicCode}`,
				),
			}
		: null;

	return (
		<div className="grid gap-6">
			<Button asChild variant="link" size="sm" className="w-fit px-0 text-code-muted hover:text-code-ink">
				<Link href="/portal/calendar">
					<ArrowLeft className="size-4" />
					Back to calendar
				</Link>
			</Button>

			<header className="grid min-w-0 gap-4 border-b border-code-line/30 pb-6">
				<div className="flex flex-col items-start gap-3 sm:flex-row sm:items-center sm:justify-between">
					<h1 className="min-w-0 break-words font-serif text-code-page font-normal leading-tight tracking-normal text-code-ink">
						{event.title}
					</h1>
					{isPast && !event.readOnly ? (
						<Badge tone={event.iAttended ? "positive" : "neutral"} appearance="minimal">
							{event.iAttended ? "Attended" : "Didn't attend"}
						</Badge>
					) : null}
				</div>
				<p className="text-code-body leading-relaxed text-code-muted">
					{event.place} · {formatEventRange(event.startsAt, event.endsAt, event.allDay)} Manila time
				</p>
				{event.readOnly ? (
					<p className="rounded-lg border border-code-line/30 bg-code-quiet/35 p-3 text-sm text-code-muted">
						Informational event. No signup or check-in.
					</p>
				) : null}
				{isPast && !event.readOnly ? (
					<p className="rounded-lg border border-code-line/30 bg-code-quiet/35 p-3 text-sm text-code-muted">
						This event has ended. You can still review its details below.
					</p>
				) : null}
				{shareLinks ? (
					<EventShareBar shareUrl={shareLinks.shareUrl} googleUrl={shareLinks.googleUrl} icsUrl={shareLinks.icsUrl} />
				) : null}
				<p className="max-w-3xl whitespace-pre-wrap break-words text-code-body leading-relaxed text-code-ink">{event.description}</p>
				<div className="flex flex-wrap items-center gap-x-5 gap-y-3">
					<div className="flex items-center gap-2 text-code-body font-medium">
						<span className="grid size-8 place-items-center rounded-lg bg-code-accent-soft text-code-accent">
							<Users className="size-4" />
						</span>
						<span>{event.attendingCount === 1 ? "1 person going" : `${event.attendingCount} people going`}</span>
					</div>
					<Suspense fallback={<Skeleton className="h-4 w-28 rounded-sm" />}>
						<EventAwardsSection awardsPromise={awardLoadPromise} feedbackSharePromise={feedbackSharePromise} />
					</Suspense>
				</div>
			</header>

			<Suspense fallback={<EventRegionSkeleton rows={1} />}>
				<EventFeedbackSection feedbackPromise={feedbackPromise} />
			</Suspense>

			<Suspense fallback={<EventRegionSkeleton rows={2} />}>
				<EventPhotosSection eventId={event.id} itemsPromise={photosLoad} albumPromise={albumLoad} />
			</Suspense>
			{/* After the event, how it went is what organizers come back for, so it leads; before, it waits at the end. */}
			{isPast ? (
				<Suspense fallback={<EventRegionSkeleton rows={2} />}>
				<OrganizerFeedbackSection actor={actor} eventId={event.id} managedPromise={managedPromise} repositories={repositories} surveysOn={surveysOn} isPast={isPast} />
				</Suspense>
			) : null}

			{/* An informational event has no signup and no check-in, so the whole interaction column
			    goes away rather than rendering controls that the repository would reject. An ended event
			    drops it too: signing up means nothing then, the header badge already says whether you
			    attended, and the check-in code stays one tap away in the plus menu. */}
			{event.readOnly || isPast ? null : (
			<div className="grid min-w-0 gap-5 lg:grid-cols-[minmax(0,1fr)_320px] lg:items-start">
				<EventSignupPanel
					eventId={event.id}
					form={event.rsvpForm}
					initialState={event.myRsvp}
					initialAnswers={event.myRsvpAnswers}
				/>
				{event.iAttended ? (
					<Card>
						<CardHeader>
							<CardTitle>Check in</CardTitle>
							<CardDescription>You are marked present for this event.</CardDescription>
						</CardHeader>
						<CardContent>
							<div className="flex flex-col items-center gap-2 py-4 text-center">
						<CheckCircle2 className="size-10 text-code-positive" />
								<p className="text-sm font-medium">Checked in</p>
							</div>
						</CardContent>
					</Card>
				) : (
					<MemberCodeCard
						memberId={actor.memberId}
						title="Check in"
						description="Show this code to an organizer to be marked present."
						eventShareUrl={shareLinks?.shareUrl}
					/>
				)}
			</div>
			)}

			{/* Rows collected before the event was made informational stay visible to organizers —
			    flipping the flag hides the affordances, it does not delete history. */}
			{/* An ended event nobody signed up for has nothing to show here. */}
			<Suspense fallback={<EventRegionSkeleton rows={2} />}>
				<EventSignupResponsesSection event={event} isPast={isPast} managedPromise={managedPromise} signupsPromise={signupsPromise} />
			</Suspense>

			<Suspense fallback={<EventRegionSkeleton rows={3} />}>
				<EventManagementSection actor={actor} event={event} eventId={event.id} awardLoadPromise={awardLoadPromise} managedPromise={managedPromise} repositories={repositories} signupsPromise={signupsPromise} />
			</Suspense>

			{!isPast ? (
				<Suspense fallback={<EventRegionSkeleton rows={2} />}>
					<OrganizerFeedbackSection actor={actor} eventId={event.id} managedPromise={managedPromise} repositories={repositories} surveysOn={surveysOn} isPast={isPast} />
				</Suspense>
			) : null}
		</div>
	);
}

async function EventAwardsSection({
	awardsPromise,
	feedbackSharePromise,
}: {
	awardsPromise: Promise<EventAwardsLoad>;
	feedbackSharePromise: Promise<FeedbackShareValue | null>;
}) {
	const load = await awardsPromise;
	if (!load.ok) return <p className="text-sm text-muted-foreground">Points unavailable</p>;
	return (
		<div className="grid min-w-0 gap-2">
			<AwardSummary awards={load.rows} />
			{load.rows.some((award) => award.pointTypeActive) ? (
				<Suspense fallback={null}>
					<EventFeedbackShareSection sharePromise={feedbackSharePromise} />
				</Suspense>
			) : null}
		</div>
	);
}

async function EventFeedbackShareSection({ sharePromise }: { sharePromise: Promise<FeedbackShareValue | null> }) {
	const share = await sharePromise;
	return <FeedbackShareNote share={share} on="event" />;
}

async function EventFeedbackSection({ feedbackPromise }: { feedbackPromise: ReturnType<PortalRepositories["surveys"]["openFeedbackForEvent"]> | Promise<null> }) {
	const feedback = await feedbackPromise;
	if (!feedback || (feedback.state !== "open" && feedback.state !== "answered")) return null;
	return <FeedbackCard surveyId={feedback.surveyId} state={feedback.state} closesAt={feedback.closesAt} />;
}

async function EventPhotosSection({
	eventId,
	itemsPromise,
	albumPromise,
}: {
	eventId: string;
	itemsPromise: ReturnType<PortalRepositories["gallery"]["eventItems"]>;
	albumPromise: ReturnType<PortalRepositories["gallery"]["eventAlbum"]>;
}) {
	const [items, album] = await Promise.all([itemsPromise, albumPromise]);
	return <EventPhotos eventId={eventId} items={items} albumId={album?.id ?? null} />;
}

async function EventSignupResponsesSection({
	event,
	isPast,
	managedPromise,
	signupsPromise,
}: {
	event: EventDetailRecord;
	isPast: boolean;
	managedPromise: Promise<ManagedEventRecord | null>;
	signupsPromise: Promise<SignupRows>;
}) {
	const managed = await managedPromise;
	const canViewResponses = event.rsvpResponsesPublic || Boolean(managed && (managed.myRole === "owner" || managed.myRole === "admin" || managed.canModerate));
	if ((event.readOnly && !canViewResponses) || (isPast && event.attendingCount === 0)) return null;
	const signups = canViewResponses ? await signupsPromise : [];
	return (
		<SignupResponses
			count={event.attendingCount}
			form={event.rsvpForm}
			signups={signups}
			canViewResponses={canViewResponses}
			responsesPublic={event.rsvpResponsesPublic}
		/>
	);
}

async function EventManagementSection({
	actor,
	event,
	eventId,
	awardLoadPromise,
	managedPromise,
	repositories,
	signupsPromise,
}: {
	actor: Awaited<ReturnType<typeof requireActor>>;
	event: EventDetailRecord;
	eventId: string;
	awardLoadPromise: Promise<EventAwardsLoad>;
	managedPromise: Promise<ManagedEventRecord | null>;
	repositories: PortalRepositories;
	signupsPromise: Promise<SignupRows>;
}) {
	const managed = await managedPromise;
	if (!managed || !(managed.myRole !== null || managed.canModerate)) return null;

	const [awardLoad, pointTypeLoad, staff, attendance, invites, signups, terms, typeLoad] = await Promise.all([
		awardLoadPromise,
		managed.canSetPoints
			? repositories.pointTypes.list().then((rows) => ({ ok: true as const, rows })).catch(() => ({ ok: false as const }))
			: Promise.resolve({ ok: true as const, rows: [] }),
		repositories.events.listStaff(actor, eventId).catch(() => []),
		repositories.events.listAttendance(actor, eventId).catch(() => []),
		repositories.events.listInvites(actor, eventId).catch(() => []),
		signupsPromise,
		repositories.retention.listTerms(actor).catch(() => []),
		loadEventTypes(() => repositories.eventTypeRules.list()),
	]);
	const awardsUnavailable = !awardLoad.ok || !pointTypeLoad.ok;
	const awardRows = managed.canSetPoints && awardLoad.ok && pointTypeLoad.ok ? buildAwardEditorRows(pointTypeLoad.rows, awardLoad.rows) : [];
	const rows = typeLoad.ok ? typeLoad.rows : [];
	const allowedTypesForActor = typeLoad.ok ? allowedEventTypes(actor, rows) : [];
	// Keep the current event type selectable even if the actor can no longer create new events of that type.
	const allowedTypesForEdit = allowedTypesForActor.some((row) => row.type === managed.type)
		? allowedTypesForActor
		: [...allowedTypesForActor, ...rows.filter((row) => row.type === managed.type)];
	const currentTerm = terms.find((term) => term.isCurrent);

	return (
		<EventManagePanel
			event={{
				id: managed.id,
				title: managed.title,
				type: managed.type,
				place: managed.place,
				description: managed.description,
				startsAt: managed.startsAt,
				endsAt: managed.endsAt,
				capacity: managed.capacity,
				graceMinutes: managed.graceMinutes,
				rsvpForm: managed.rsvpFormJson,
				rsvpResponsesPublic: managed.rsvpResponsesPublic,
				allDay: Boolean(managed.allDay),
				readOnly: Boolean(managed.readOnly),
				attendingCount: event.attendingCount,
				myRole: managed.myRole,
				canModerate: managed.canModerate,
				canSetPoints: managed.canSetPoints,
			}}
			staff={staff}
			attendance={attendance}
			invites={invites}
			signups={signups}
			termId={currentTerm?.id ?? null}
			allowedEventTypes={allowedTypesForEdit}
			typeRows={rows}
			typesUnavailable={!typeLoad.ok}
			awardRows={awardRows}
			awardsUnavailable={awardsUnavailable}
			canViewArchive={canViewFeedbackArchive(actor)}
		/>
	);
}

async function OrganizerFeedbackSection({
	actor,
	eventId,
	managedPromise,
	repositories,
	surveysOn,
	isPast,
}: {
	actor: Awaited<ReturnType<typeof requireActor>>;
	eventId: string;
	managedPromise: Promise<ManagedEventRecord | null>;
	repositories: PortalRepositories;
	surveysOn: boolean;
	isPast: boolean;
}) {
	if (!surveysOn) return null;
	const managed = await managedPromise;
	const isOrganizer = managed?.myRole === "owner" || managed?.myRole === "admin";
	if (!isOrganizer) return null;
	const [organizerFeedback, debrief] = await Promise.all([
		repositories.surveyResults.getOrganizerResults(actor, eventId).catch((error: unknown) => {
			console.error("Could not load the organizer feedback.", { eventId, error: errorLabel(error) });
			return null;
		}),
		repositories.eventDebriefs
			.get(actor, eventId)
			.then((row) => ({ ok: true as const, view: debriefView(row) }))
			.catch((error: unknown) => {
				console.error("Could not load the event debrief.", { eventId, error: errorLabel(error) });
				return { ok: false as const };
			}),
	]);
	if (!isPast && (organizerFeedback === null || organizerFeedback.state === "none")) return null;
	return <OrganizerFeedback eventId={eventId} feedback={organizerFeedback} debrief={debrief.ok ? debrief.view : null} />;
}

function EventRegionSkeleton({ rows }: { rows: number }) {
	return (
		<Card aria-hidden="true" className="border border-border/60 bg-card shadow-none">
			<CardContent className="grid gap-3 p-4 sm:p-5">
				<Skeleton className="h-5 w-40" />
				{Array.from({ length: rows }, (_, index) => <Skeleton key={index} className="h-12 w-full rounded-lg" />)}
			</CardContent>
		</Card>
	);
}

function AwardSummary({ awards }: { awards: EventPointAwardRow[] }) {
	const activeAwards = awards.filter((award) => award.pointTypeActive);
	if (activeAwards.length === 0) {
		return <Badge tone="neutral" appearance="minimal">No points</Badge>;
	}

	return (
		<ul className="flex flex-wrap gap-x-4 gap-y-1">
			{activeAwards.map((award) => (
				<li key={award.pointTypeId} className="inline-flex items-baseline gap-1.5 text-sm">
					<span className="tabular-nums font-medium text-code-accent">
						{award.points} {Math.abs(award.points) === 1 ? "pt" : "pts"}
					</span>
					<span className="text-code-muted">{award.pointTypeLabel}</span>
				</li>
			))}
		</ul>
	);
}

function SignupResponses({
	count,
	form,
	signups,
	canViewResponses,
	responsesPublic,
}: {
	count: number;
	form: EventSignupField[];
	signups: SignupResponseRow[];
	canViewResponses: boolean;
	responsesPublic: boolean;
}) {
	return (
		<Card role="region" aria-labelledby="people-going-heading">
			<CardHeader>
				<div className="flex items-center gap-2">
					<span className="grid size-8 place-items-center rounded-lg bg-secondary text-accent">
						<Users className="size-4" />
					</span>
					<div>
						<CardTitle id="people-going-heading">People going</CardTitle>
						<p className="text-xs text-muted-foreground">{count} signed up</p>
					</div>
				</div>
			</CardHeader>

			<CardContent className="grid gap-3">
				{canViewResponses ? (
					signups.length > 0 ? (
						<ul className="divide-y divide-border rounded-lg border border-border">
							{signups.map((row) => (
								<li key={row.memberId} className="grid gap-2 px-3 py-3">
									<div className="flex items-center justify-between gap-3">
										<p className="truncate font-medium">{displayName(row)}</p>
										<Badge tone={row.scannedAt ? "positive" : "neutral"} appearance="minimal" className="shrink-0 text-[10px]">
											{row.scannedAt ? "Present" : "Going"}
										</Badge>
									</div>
									<AnswerList form={form} answers={row.answers} />
								</li>
							))}
						</ul>
					) : (
						<p className="text-sm text-muted-foreground">No one has signed up yet.</p>
					)
				) : null}
				{canViewResponses && !responsesPublic ? (
					<p className="text-xs text-muted-foreground">Responses are private to organizers.</p>
				) : null}
			</CardContent>
		</Card>
	);
}

function AnswerList({ form, answers }: { form: EventSignupField[]; answers: EventSignupAnswers }) {
	const entries = Object.entries(answers);
	if (entries.length === 0) return <p className="text-xs text-muted-foreground">No form answers.</p>;

	return (
		<dl className="grid divide-y divide-code-line/20 border-t border-code-line/20 pt-1 text-xs">
			{entries.map(([fieldId, value]) => (
				<div key={fieldId} className="grid gap-1 py-2 sm:grid-cols-[minmax(8rem,12rem)_1fr]">
					<dt className="font-medium text-muted-foreground">{answerLabel(form, fieldId)}</dt>
					<dd className="min-w-0 break-words text-foreground">{value}</dd>
				</div>
			))}
		</dl>
	);
}

function displayName(m: { fullName?: string | null; name?: string | null }): string {
	return m.fullName ?? m.name ?? "Member";
}
