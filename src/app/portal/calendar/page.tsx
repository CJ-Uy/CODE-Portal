import { Suspense } from "react";
import { getRepositories } from "@/db";
import { allowedEventTypes } from "@/db/repositories/eventTypeRules";
import type { EventCalendarView } from "@/components/codeponents/events-calendar";
import { loadEventTypes } from "@/lib/event-type-load";
import { formatEstimate } from "@/lib/feedback/editor-input";
import { estimateSeconds } from "@/lib/feedback/stats";
import { parseIsoDay } from "@/lib/calendar-time-grid";
import { toLocalDate, utc8Parts } from "@/lib/date-slots";
import { requireActor } from "@/server/auth/actor";
import { can } from "@/server/auth/permissions";
import { isFeatureEnabled } from "@/server/features";
import { canViewFeedbackArchive } from "@/server/feedback/archive-access";
import { CalendarWorkspace } from "./calendar-workspace";
import { CreateEventSheet } from "./create-event-sheet";

export const dynamic = "force-dynamic";

export default async function CalendarPage({
	searchParams,
}: {
	searchParams: Promise<{ year?: string; month?: string; view?: string; date?: string }>;
}) {
	const params = await searchParams;
	const routeDate = parseIsoDay(params.date);
	const today = utc8Parts(new Date());
	const todayIso = toLocalDate(new Date());
	const requestedYear = Number(params.year);
	const requestedMonth = Number(params.month);
	const year = requestedYear >= 2000 && requestedYear <= 2100
		? requestedYear
		: routeDate
			? Number(routeDate.slice(0, 4))
			: today.year;
	const month = requestedMonth >= 1 && requestedMonth <= 12
		? requestedMonth
		: routeDate
			? Number(routeDate.slice(5, 7))
			: today.month;
	const monthStart = `${year}-${String(month).padStart(2, "0")}-01`;
	const selectedDay = routeDate ?? (todayIso.startsWith(monthStart.slice(0, 7)) ? todayIso : monthStart);
	const initialMonth = new Date(year, month - 1, 1, 12);
	const initialSelectedDate = dayDate(selectedDay);
	const initialView = parseView(params.view);
	const actor = await requireActor();
	const repositories = await getRepositories();
	const initialItems = await repositories.calendar.getMonth(actor, { year, month }).catch(() => []);

	return (
		<div className="grid min-w-0 gap-5">
			<CalendarWorkspace
				initialItems={initialItems}
				initialMonth={initialMonth}
				initialSelectedDate={initialSelectedDate}
				initialView={initialView}
			/>
			<Suspense fallback={null}>
				<CreateEventControl />
			</Suspense>
		</div>
	);
}

function dayDate(iso: string) {
	const [year, month, day] = iso.split("-").map(Number);
	return new Date(year, month - 1, day, 12);
}

function parseView(value?: string): EventCalendarView {
	if (value === "day") return "day";
	if (value === "agenda" || value === "list") return "agenda";
	return "month";
}

async function CreateEventControl() {
	const actor = await requireActor();
	const repositories = await getRepositories();
	const offerFeedback = isFeatureEnabled("surveys") && can(actor, "survey:configure");
	const [typeLoad, templates] = await Promise.all([
		loadEventTypes(() => repositories.eventTypeRules.list()),
		offerFeedback ? repositories.surveys.listTemplates(actor).catch(() => []) : Promise.resolve([]),
	]);
	return (
		<CreateEventSheet
			allowedTypes={typeLoad.ok ? allowedEventTypes(actor, typeLoad.rows) : []}
			typesUnavailable={!typeLoad.ok}
			canSetReadOnly={can(actor, "event:moderate")}
			canViewArchive={canViewFeedbackArchive(actor)}
			hideTrigger
			feedbackTemplates={templates.map((template) => ({
				id: template.id,
				label: `${template.name} (${template.questionsJson.length} ${template.questionsJson.length === 1 ? "question" : "questions"}, ${formatEstimate(estimateSeconds(template.questionsJson)).toLowerCase()})`,
			}))}
		/>
	);
}
