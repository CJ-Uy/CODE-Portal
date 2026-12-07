/** Convert a Manila wall-clock input into a Date whose local fields match that input. */
export function dateFromManilaInput(value: string): Date | null {
	if (!value) return null;
	const [day, time = "00:00"] = value.split("T");
	const [year, month, date] = day.split("-").map(Number);
	const [hour, minute] = time.split(":").map(Number);
	if (!year || !month || !date) return null;
	return new Date(year, month - 1, date, hour ?? 0, minute ?? 0);
}

/** Read the browser-local fields as a Manila wall-clock value for the existing event actions. */
export function manilaInputFromDate(value: Date): string {
	const pad = (part: number) => String(part).padStart(2, "0");
	return `${value.getFullYear()}-${pad(value.getMonth() + 1)}-${pad(value.getDate())}T${pad(value.getHours())}:${pad(value.getMinutes())}`;
}

export function dateFromManilaDayKey(value: string): Date | undefined {
	if (!value) return undefined;
	const [year, month, day] = value.split("-").map(Number);
	if (!year || !month || !day) return undefined;
	return new Date(year, month - 1, day, 12);
}

export function manilaDayKeyFromDate(value: Date | undefined): string {
	if (!value) return "";
	return manilaInputFromDate(new Date(value.getFullYear(), value.getMonth(), value.getDate(), 12)).slice(0, 10);
}
