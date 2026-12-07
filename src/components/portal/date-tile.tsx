import { toLocalDate } from "@/lib/date-slots";
import { cn } from "@/lib/utils";

const MONTHS = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];

/** The small month-and-day block that leads an event row, in Manila time. `today` fills it light blue. */
export function DateTile({ date, today = false, featured = false }: { date: Date; today?: boolean; featured?: boolean }) {
	const [, month, day] = toLocalDate(date).split("-").map(Number);
	return (
		<div
			className={cn(
				"flex shrink-0 flex-col items-center leading-none",
				featured
					? "w-16 rounded-xl border border-code-line/40 bg-code-surface px-2 py-2 text-code-accent shadow-none"
					: "w-11 rounded-lg border py-1.5",
				!featured && (today ? "border-secondary bg-secondary" : "border-border"),
			)}
		>
			<span className={cn("font-medium", featured ? "text-xs" : "text-[11px] text-primary")}>
				{MONTHS[(month ?? 1) - 1]}
			</span>
			<span className={cn("font-sans font-semibold tabular-nums", featured ? "text-3xl" : "text-lg")}>{day}</span>
		</div>
	);
}
