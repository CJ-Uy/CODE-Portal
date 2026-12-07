"use client";

import { useId, useState, useTransition } from "react";
import { Flag } from "lucide-react";
import { Button } from "@/components/codeponents/button";
import { DialogTitle } from "@/components/codeponents/dialog";
import { Field, FieldError, FieldLabel, FieldLegend, FieldSet } from "@/components/codeponents/field";
import { RadioGroup, RadioGroupItem } from "@/components/codeponents/radio-group";
import { Textarea } from "@/components/codeponents/textarea";
import { useToast } from "@/components/codeponents/toast";
import { actionErrorMessage } from "@/app/portal/library/editor-input";
import { reportAction } from "@/app/portal/library/item-actions";
import { REPORT_REASONS, REPORT_REASON_OPTIONS, type ReportReason } from "@/lib/library/taxonomy";
import { cn } from "@/lib/utils";
import { Modal } from "./modal";

/** Tells the library moderators about an item (or a shared list). A reason from a fixed list, plus optional words. */
export function ReportButton({ itemId, listId }: { itemId?: string; listId?: string }) {
	const toast = useToast();
	const titleId = useId();
	const detailsId = useId();
	const reasonId = useId();
	const [open, setOpen] = useState(false);
	const [reason, setReason] = useState<ReportReason | null>(null);
	const [details, setDetails] = useState("");
	const [error, setError] = useState("");
	const [pending, startTransition] = useTransition();

	const send = () =>
		startTransition(async () => {
			if (!reason) return;
			setError("");
			try {
				await reportAction({ itemId, listId, reason, details });
				setOpen(false);
				setReason(null);
				setDetails("");
				toast({ message: "Report sent. A library moderator will take a look." });
			} catch (e) {
				setError(actionErrorMessage(e, "Could not send the report. Try again."));
			}
		});

	return (
		<>
			<Button type="button" variant="ghost" aria-haspopup="dialog" onClick={() => setOpen(true)}>
				<Flag aria-hidden />
				Report
			</Button>
			<Modal open={open} onOpenChange={setOpen} locked={pending} labelledBy={titleId}>
				<div className="grid gap-4 p-5">
					<DialogTitle id={titleId}>
						Report this {listId ? "list" : "item"}
					</DialogTitle>
					<FieldSet className="gap-2">
						<FieldLegend>What is wrong?</FieldLegend>
						<RadioGroup value={reason ?? ""} onValueChange={(value) => setReason(value as ReportReason)} disabled={pending} className="gap-2">
							{REPORT_REASONS.map((value) => (
								<div
									key={value}
									className={cn("flex min-h-11 items-center gap-3 rounded-lg border border-border p-3 text-sm", reason === value && "border-primary bg-secondary/50")}
								>
									<RadioGroupItem id={`${reasonId}-${value}`} value={value} />
									<FieldLabel htmlFor={`${reasonId}-${value}`} className="cursor-pointer font-normal">{REPORT_REASON_OPTIONS[value]}</FieldLabel>
								</div>
							))}
						</RadioGroup>
					</FieldSet>
					<Field className="gap-1">
						<FieldLabel htmlFor={detailsId}>Details (optional)</FieldLabel>
						<Textarea id={detailsId} value={details} onChange={(event) => setDetails(event.target.value)} maxLength={1000} rows={3} disabled={pending} />
					</Field>
					{error ? (
						<FieldError role="alert" className="[overflow-wrap:anywhere]">
							{error}
						</FieldError>
					) : null}
					<div className="flex flex-wrap justify-end gap-2">
						<Button type="button" variant="outline" disabled={pending} onClick={() => setOpen(false)}>
							Cancel
						</Button>
						<Button type="button" disabled={!reason || pending} onClick={send}>
							{pending ? "Sending..." : "Send report"}
						</Button>
					</div>
				</div>
			</Modal>
		</>
	);
}
