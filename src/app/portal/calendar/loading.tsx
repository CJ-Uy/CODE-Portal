import { RouteFallback } from "@/components/portal/route-fallback";
import { CalendarRouteFallback, EventRouteFallback } from "./route-loading";

export default function CalendarLoading() {
	return (
		<RouteFallback
			path="/portal/calendar"
			match={<CalendarRouteFallback />}
			other={<EventRouteFallback />}
		/>
	);
}
