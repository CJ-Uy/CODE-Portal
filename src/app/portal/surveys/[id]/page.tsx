import Link from "next/link";
import { notFound, redirect } from "next/navigation";
import { signInPath } from "@/server/auth/sign-in";
import { ArrowLeft, CheckCircle2, Eye } from "lucide-react";
import { getRepositories } from "@/db";
import { RESPONDENT_STATE_MESSAGES, type RespondentView } from "@/db/repositories/surveys";
import type { SurveyQuestion } from "@/db/types";
import { Button } from "@/components/codeponents/button";
import { Card, CardContent } from "@/components/codeponents/card";
import { Field, FieldDescription, FieldLabel, FieldLegend, FieldSet } from "@/components/codeponents/field";
import { RadioGroup, RadioGroupItem } from "@/components/codeponents/radio-group";
import { Textarea } from "@/components/codeponents/textarea";
import { formatUtc8DateTime } from "@/lib/date-slots";
import { formatEstimate } from "@/lib/feedback/editor-input";
import { parseOptions, safeFeedbackError, scaleLabels } from "@/lib/feedback/form";
import { estimateSeconds } from "@/lib/feedback/stats";
import { pointsPhrase } from "@/lib/points";
import { FeedbackShareNote } from "@/components/feedback-share-note";
import { getActor } from "@/server/auth/actor";
import { can, type Actor } from "@/server/auth/permissions";
import { isFeatureEnabled } from "@/server/features";
import { submitResponseAction } from "./actions";
import { SubmitButton } from "./submit-button";

export const dynamic = "force-dynamic";

// Square scale controls keep a clear selected state while RadioGroup handles form submission.
const SCALE_LABEL =
	"relative flex min-w-0 cursor-pointer items-center justify-center border border-code-line/45 bg-code-surface text-sm font-semibold text-code-ink transition-colors hover:border-code-accent/55 peer-data-[state=checked]:border-code-accent peer-data-[state=checked]:bg-code-accent peer-data-[state=checked]:text-code-accent-foreground peer-focus-visible:ring-2 peer-focus-visible:ring-code-ring/60";

export default async function MemberSurveyPage({
	params,
	searchParams,
}: {
	params: Promise<{ id: string }>;
	searchParams: Promise<{ done?: string; error?: string; preview?: string }>;
}) {
	if (!isFeatureEnabled("surveys")) notFound();
	const actor = await getActor();
	if (!actor) redirect(await signInPath());

	const [{ id }, { done, error, preview }, repositories] = await Promise.all([params, searchParams, getRepositories()]);
	// Only someone who can configure surveys gets a preview; for anyone else the parameter does nothing.
	const isPreview = preview === "1" && can(actor, "survey:configure");
	// surveys has no shared-dev internal proxy yet; degrade to not-found instead of crashing.
	const detail = isPreview ? await previewView(repositories, actor, id) : await repositories.surveys.getForRespondent(actor, id).catch(() => null);
	if (!detail) notFound();

	const { survey, questions, eventTitle, state } = detail;
	const backHref = isPreview ? `/portal/admin/content/surveys/${survey.id}` : survey.eventId ? `/portal/calendar/${survey.eventId}` : "/portal";
	// Points are only promised while their point type is active, which is also when answering awards them.
	// An event's form pays the rest of the event's points instead of points for answering.
	const pointType =
		survey.pointsAward > 0 && !survey.eventId
			? (await repositories.pointTypes.list().catch(() => [])).find((type) => type.id === survey.pointTypeId && type.active)
			: undefined;
	const points = pointType ? pointsPhrase(survey.pointsAward, pointType.label) : null;
	const share = survey.eventId && !isPreview ? await repositories.retention.eventFeedbackShare(actor, survey.eventId).catch(() => null) : null;

	return (
		<div className="mx-auto grid w-full min-w-0 max-w-2xl gap-6">
			<Button asChild variant="link" size="sm" className="w-fit px-0 text-code-muted hover:text-code-ink">
				<Link href={backHref}>
					<ArrowLeft className="size-4" />
					{isPreview ? "Back to the form" : backHref === "/portal" ? "Back to portal" : "Back to event"}
				</Link>
			</Button>
			<header className="grid min-w-0 gap-2">
				<h1 className="min-w-0 font-serif text-code-page font-normal leading-tight tracking-normal text-code-ink text-balance [overflow-wrap:anywhere]">
					{eventTitle ? `How was ${eventTitle}?` : survey.title}
				</h1>
				{state === "open" ? (
					<>
						<p className="flex min-w-0 flex-wrap gap-x-2 gap-y-1 text-sm text-code-muted">
							<span>
								{questions.length} {questions.length === 1 ? "question" : "questions"}
							</span>
							<span aria-hidden="true">&middot;</span>
							<span>{formatEstimate(estimateSeconds(questions))}</span>
							{survey.closesAt ? (
								<>
									<span aria-hidden="true">&middot;</span>
									<span>Closes {formatUtc8DateTime(survey.closesAt)}</span>
								</>
							) : null}
						</p>
						{points ? <p className="min-w-0 text-sm font-medium [overflow-wrap:anywhere]">You&apos;ll get {points} for answering.</p> : null}
						<FeedbackShareNote share={share} on="form" />
						<div className="flex min-w-0 items-start gap-2.5 rounded-xl border border-code-line/25 bg-code-quiet/35 p-3 text-sm text-code-ink">
							<Eye className="mt-0.5 size-4 shrink-0 text-code-muted" aria-hidden="true" />
							<span className="grid min-w-0 gap-0.5">
								<span>CRS sees your name with your answers. Organizers see them without names.</span>
								<span className="text-xs text-code-muted">Used only for evaluation (RA 10173).</span>
							</span>
						</div>
					</>
				) : null}
			</header>

			{isPreview ? (
				<Card role="status" className="border border-code-line/30 shadow-none">
					<CardContent className="p-3 text-sm font-medium text-code-ink">
						Preview. This is how members see the form. Nothing here is saved or sent.
					</CardContent>
				</Card>
			) : null}

			{isPreview ? (
				<fieldset disabled className="grid min-w-0 gap-4 border-0 p-0 [&_input]:cursor-default [&_label]:cursor-default">
					<QuestionCards questions={questions} />
				</fieldset>
			) : state === "open" ? (
				<form action={submitResponseAction} className="grid gap-4">
					<input type="hidden" name="surveyId" value={survey.id} />
					{error ? (
						<Card role="alert" className="border border-code-warning/35 bg-code-warning/10 shadow-none">
							<CardContent className="p-3 text-sm font-medium text-code-ink">{safeFeedbackError(error)}</CardContent>
						</Card>
					) : null}
					<QuestionCards questions={questions} />
					<SubmitButton />
				</form>
			) : (
				<StateCard
					message={
						done && state === "answered" ? `Thanks, feedback sent.${points ? ` You got ${points}.` : survey.eventId ? " Any points this event still owed you are on your retention page." : ""}` : RESPONDENT_STATE_MESSAGES[state]
					}
					hint={done && state === "answered" ? null : stateHint(state, survey.closesAt)}
					thanked={state === "answered"}
					backHref={backHref}
					previewHref={can(actor, "survey:configure") && state !== "answered" ? `/portal/surveys/${encodeURIComponent(survey.id)}?preview=1` : null}
				/>
			)}
		</div>
	);
}

// A signed-in configurer sees the saved questions of any form, drafts included, as if it were open to them.
async function previewView(repositories: Awaited<ReturnType<typeof getRepositories>>, actor: Actor, id: string): Promise<RespondentView | null> {
	const detail = await repositories.surveys.getById(actor, id).catch(() => null);
	if (!detail) return null;
	const event = detail.survey.eventId ? await repositories.events.getById(actor, detail.survey.eventId).catch(() => null) : null;
	return { survey: detail.survey, questions: detail.questions, eventTitle: event?.title ?? null, state: "open" };
}

function QuestionCards({ questions }: { questions: SurveyQuestion[] }) {
	return (
		<>
			{questions.some((question) => question.required) ? (
				<FieldDescription className="text-xs">
					<span aria-hidden="true">* </span>Required
				</FieldDescription>
			) : null}
			{questions.map((question, index) => (
				<Card key={question.id} className="border border-code-line/30 shadow-none">
					<CardContent className="p-4 sm:p-5">
						{question.type === "text" ? (
							<TextQuestion question={question} index={index} />
						) : (
							<FieldSet className="min-w-0 gap-3" aria-describedby={question.help ? `help-${question.id}` : undefined}>
								<FieldLegend id={`question-legend-${question.id}`} className="w-full min-w-0 text-base leading-snug [overflow-wrap:anywhere]">
									<Prompt question={question} index={index} />
								</FieldLegend>
								<Help question={question} />
								{question.type === "scale" ? <ScaleOptions question={question} /> : <ChoiceOptions question={question} />}
							</FieldSet>
						)}
					</CardContent>
				</Card>
			))}
		</>
	);
}

// Why the form isn't there, so nobody is left guessing whether something broke.
function stateHint(state: Exclude<RespondentView["state"], "open">, closesAt: Date | null): string {
	switch (state) {
		case "closed":
			return closesAt && closesAt <= new Date()
				? `It closed ${formatUtc8DateTime(closesAt)}.`
				: "CRS closed it early.";
		case "staff":
			return "You're on this event's team. Add your notes to its debrief instead.";
		case "answered":
			return "Each person answers once.";
		case "ineligible":
			return "It's for invited members and checked-in attendees. Ask CRS if that's you.";
	}
}

function StateCard({
	message,
	hint,
	thanked,
	backHref,
	previewHref,
}: {
	message: string;
	hint: string | null;
	thanked: boolean;
	backHref: string;
	previewHref: string | null;
}) {
	return (
		<Card>
			<CardContent className="grid justify-items-start gap-4 p-5">
				<div className="grid min-w-0 gap-1">
					<p className="flex min-w-0 items-center gap-2 text-base font-medium">
						{thanked ? <CheckCircle2 className="size-5 shrink-0 text-code-positive" /> : null}
						<span className="min-w-0 [overflow-wrap:anywhere]">{message}</span>
					</p>
					{hint ? <p className="min-w-0 text-sm text-code-muted">{hint}</p> : null}
				</div>
				<div className="flex flex-wrap gap-3">
					<Button asChild variant="outline">
						<Link href={backHref}>{backHref === "/portal" ? "Back to portal" : "Back to event"}</Link>
					</Button>
					{previewHref ? (
						<Button asChild variant="ghost">
							<Link href={previewHref}>See the questions</Link>
						</Button>
					) : null}
				</div>
			</CardContent>
		</Card>
	);
}

function Prompt({ question, index }: { question: SurveyQuestion; index: number }) {
	return (
		<>
			<span className="tabular-nums text-code-muted">{index + 1}.</span> {question.prompt}
			{question.required ? (
				<>
					<span aria-hidden="true" className="text-code-danger">
						{" "}
						*
					</span>
					<span className="sr-only"> (required)</span>
				</>
			) : null}
		</>
	);
}

function Help({ question }: { question: SurveyQuestion }) {
	if (!question.help) return null;
	return (
		<FieldDescription id={`help-${question.id}`} className="-mt-1 min-w-0 [overflow-wrap:anywhere]">
			{question.help}
		</FieldDescription>
	);
}

function TextQuestion({ question, index }: { question: SurveyQuestion; index: number }) {
	return (
		<Field className="min-w-0 gap-3">
			<FieldLabel htmlFor={`q-${question.id}`} className="text-base leading-snug [overflow-wrap:anywhere]">
				<Prompt question={question} index={index} />
			</FieldLabel>
			<Help question={question} />
			<Textarea
				id={`q-${question.id}`}
				name={`q:${question.id}`}
				rows={4}
				maxLength={2000}
				required={question.required}
				aria-describedby={question.help ? `help-${question.id}` : undefined}
			/>
		</Field>
	);
}

function ScaleOptions({ question }: { question: SurveyQuestion }) {
	const [low, high] = scaleLabels(question.optionsJson);
	return (
		<div className="grid gap-2">
			<RadioGroup
				name={`q:${question.id}`}
				required={question.required}
				aria-labelledby={`question-legend-${question.id}`}
				className="grid grid-cols-5 gap-1.5"
			>
				{[1, 2, 3, 4, 5].map((value) => {
					const optionId = `q-${question.id}-scale-${value}`;
					return (
						<div key={value} className="relative grid">
							<RadioGroupItem id={optionId} value={String(value)} className="peer sr-only" />
							<FieldLabel htmlFor={optionId} className={`${SCALE_LABEL} h-12 rounded-lg`}>
								{value}
							</FieldLabel>
						</div>
					);
				})}
			</RadioGroup>
			<div className="grid grid-cols-2 gap-3 text-xs text-code-muted">
				<span className="min-w-0 [overflow-wrap:anywhere]">{low}</span>
				<span className="min-w-0 text-right [overflow-wrap:anywhere]">{high}</span>
			</div>
		</div>
	);
}

function ChoiceOptions({ question }: { question: SurveyQuestion }) {
	return (
		<RadioGroup
			name={`q:${question.id}`}
			required={question.required}
			aria-labelledby={`question-legend-${question.id}`}
			className="grid min-w-0 gap-2"
		>
			{parseOptions(question.optionsJson).map((option, index) => {
				const optionId = `q-${question.id}-choice-${index}`;
				return (
					<div key={option} className="grid min-w-0 max-w-full grid-cols-[minmax(0,1fr)_auto] items-center gap-3 rounded-md border border-code-line/35 px-3 py-3 has-[[data-state=checked]]:border-code-accent/60 has-[[data-state=checked]]:bg-code-accent/5 has-[:focus-visible]:ring-2 has-[:focus-visible]:ring-code-ring/60">
						<RadioGroupItem id={optionId} value={option} className="peer sr-only" />
						<FieldLabel htmlFor={optionId} className="min-w-0 cursor-pointer text-left text-sm font-medium leading-5 text-code-ink [overflow-wrap:anywhere]">
							<span className="min-w-0 [overflow-wrap:anywhere]">{option}</span>
						</FieldLabel>
						<span aria-hidden="true" className="size-4 shrink-0 rounded-full border border-code-line/70 peer-data-[state=checked]:border-code-accent peer-data-[state=checked]:bg-code-accent" />
					</div>
				);
			})}
		</RadioGroup>
	);
}
