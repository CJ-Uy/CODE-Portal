"use client";

import { useState } from "react";
import { QrCode } from "lucide-react";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/codeponents/card";
import { Label } from "@/components/codeponents/label";
import { RadioGroup, RadioGroupItem } from "@/components/codeponents/radio-group";
import { QrCanvas } from "@/components/qr-canvas";
import { encodeMemberCode } from "@/lib/member-code";

export function MemberCodeCard({
	memberId,
	title = "Event check-in",
	description = "Show this to an event host to be marked present. Your code never changes.",
	eventShareUrl,
	className,
}: {
	memberId: string;
	title?: string;
	description?: string;
	/**
	 * Only an event page has a share link to offer. Without it the toggle never renders and
	 * the card behaves exactly as it did before — the profile page and portal shell are untouched.
	 */
	eventShareUrl?: string;
	className?: string;
}) {
	const [mode, setMode] = useState<"member" | "event">("member");
	const onEvent = Boolean(eventShareUrl) && mode === "event";

	return (
		<Card className={className}>
			<CardHeader>
				<CardTitle className="flex items-center gap-2">
					<span className="grid size-7 place-items-center rounded-lg bg-code-accent-soft text-code-accent">
						<QrCode className="size-4" />
					</span>
					{title}
				</CardTitle>
				<CardDescription>{onEvent ? "Anyone who scans this opens the event page." : description}</CardDescription>
			</CardHeader>
			<CardContent className="flex flex-col items-center gap-3">
				{eventShareUrl ? (
					<RadioGroup
						aria-label="Choose the QR code"
						orientation="horizontal"
						value={mode}
						onValueChange={(value) => setMode(value as "member" | "event")}
						className="w-full grid-cols-2 gap-2"
					>
						<div className={`flex min-h-11 min-w-0 items-center gap-2 rounded-lg border px-3 ${mode === "member" ? "border-code-ring/65 bg-code-accent-soft/50" : "border-code-line/30 bg-code-surface"}`}>
							<RadioGroupItem id="member-code-mode" value="member" />
							<Label htmlFor="member-code-mode" className="min-w-0 cursor-pointer">Your code</Label>
						</div>
						<div className={`flex min-h-11 min-w-0 items-center gap-2 rounded-lg border px-3 ${mode === "event" ? "border-code-ring/65 bg-code-accent-soft/50" : "border-code-line/30 bg-code-surface"}`}>
							<RadioGroupItem id="event-code-mode" value="event" />
							<Label htmlFor="event-code-mode" className="min-w-0 cursor-pointer">Event QR</Label>
						</div>
					</RadioGroup>
				) : null}
				<QrCanvas
					payload={onEvent && eventShareUrl ? eventShareUrl : encodeMemberCode(memberId)}
					label={onEvent ? "Event share link QR code" : "Member attendance QR code"}
				/>
				{onEvent && eventShareUrl ? (
					// ponytail: no copy button here, the share bar above already owns that affordance.
					<p className="min-w-0 break-all text-center text-xs text-muted-foreground">{eventShareUrl}</p>
				) : (
					<p className="text-center text-xs text-muted-foreground">Check-in opens 30 minutes before each event starts.</p>
				)}
			</CardContent>
		</Card>
	);
}
