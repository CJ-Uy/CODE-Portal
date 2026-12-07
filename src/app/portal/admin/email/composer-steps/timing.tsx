"use client";

import type { Dispatch, SetStateAction } from "react";
import { toLocalInput } from "@/lib/date-slots";

export function TimingStep({ timing, at, setTiming, setAt }: {
	timing: "now" | "at";
	at: string;
	setTiming: Dispatch<SetStateAction<"now" | "at">>;
	setAt: Dispatch<SetStateAction<string>>;
}) {
	return (
		<fieldset className="grid gap-2">
			<legend className="sr-only">When to send</legend>
			{(["now", "at"] as const).map((mode) => (
				<label key={mode} className="flex cursor-pointer items-start gap-3 rounded-lg border border-border p-3 transition-colors has-[:checked]:border-primary has-[:checked]:bg-secondary/50">
					<input type="radio" name="timing" checked={timing === mode} onChange={() => setTiming(mode)} className="mt-1 accent-[#06192F]" />
					<span className="grid gap-2">
						<span className="font-medium">{mode === "now" ? "Send now" : "Schedule"}</span>
						{mode === "now" ? (
							<span className="text-sm text-muted-foreground">Starts in 2 minutes. You can undo until then.</span>
						) : (
							<input
								type="datetime-local"
								value={at}
								min={toLocalInput(new Date())}
								onChange={(event) => setAt(event.target.value)}
								disabled={timing !== "at"}
								className="h-9 rounded-md border border-input bg-background px-3 text-sm disabled:opacity-50"
								aria-label="Send date and time, Manila time"
							/>
						)}
					</span>
				</label>
			))}
		</fieldset>
	);
}
