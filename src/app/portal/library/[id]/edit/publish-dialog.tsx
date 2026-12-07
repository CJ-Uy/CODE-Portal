"use client";

import { useId, useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { Modal } from "@/components/library/modal";
import { Button } from "@/components/codeponents/button";
import { DialogTitle } from "@/components/codeponents/dialog";
import { FieldDescription, FieldError, FieldLabel, FieldLegend, FieldSet } from "@/components/codeponents/field";
import { RadioGroup, RadioGroupItem } from "@/components/codeponents/radio-group";
import { actionErrorMessage } from "../../editor-input";
import { flagClientDataAction, publishAction } from "../../editor-actions";

type PublishProps = {
	open: boolean;
	onOpenChange: (open: boolean) => void;
	itemId: string;
	/** What the draft still lacks; while there is anything, the dialog lists it instead of asking. */
	problems: string[];
	/** Saves pending edits first. False means they could not be saved. */
	beforePublish: () => Promise<boolean>;
};

const OUTCOME = {
	no: { label: "Publish now", text: "Goes live now. Every CODE member can open it." },
	yes: { label: "Send for approval", text: "Goes to a library moderator for approval. Only you and the moderators can see it until then." },
} as const;

export function PublishDialog({ open, onOpenChange, itemId, problems, beforePublish }: PublishProps) {
	const router = useRouter();
	const choiceId = useId();
	const [answer, setAnswer] = useState<"yes" | "no" | null>(null);
	const [error, setError] = useState("");
	const [done, setDone] = useState(false);
	const [pending, startTransition] = useTransition();

	const confirm = () =>
		startTransition(async () => {
			if (!answer) return;
			setError("");
			if (!(await beforePublish())) {
				setError("Your latest changes could not be saved. Fix that, then publish.");
				return;
			}
			try {
				const { status } = await publishAction({ itemId, containsClientData: answer === "yes" });
				setDone(true);
				router.push(status === "published" ? `/portal/library/${itemId}` : "/portal/library/mine");
			} catch (e) {
				setError(actionErrorMessage(e, "Could not publish. Reload the page and try again."));
			}
		});

	return (
		<Modal open={open} onOpenChange={onOpenChange} locked={pending || done} labelledBy="publish-title">
			<div className="grid gap-4 p-5">
				<DialogTitle id="publish-title">
					{problems.length > 0 ? "Not ready yet" : "Publish this item"}
				</DialogTitle>
				{problems.length > 0 ? (
					<>
						<ul className="list-disc space-y-1 pl-5 text-sm">
							{problems.map((problem) => (
								<li key={problem}>{problem}</li>
							))}
						</ul>
						<div className="flex justify-end">
							<Button type="button" onClick={() => onOpenChange(false)}>
								Keep editing
							</Button>
						</div>
					</>
				) : (
					<>
						<FieldSet className="gap-2">
							<FieldLegend>Does this include client names or client data?</FieldLegend>
							<RadioGroup
								name="client-data"
								value={answer ?? undefined}
								required
								disabled={pending || done}
								onValueChange={(value) => setAnswer(value as "yes" | "no")}
								className="gap-2"
							>
								{(["no", "yes"] as const).map((value) => {
									const id = `${choiceId}-${value}`;
									return (
										<div key={value} className="flex min-w-0 items-start gap-3 rounded-lg border border-border p-3 has-[[data-state=checked]]:border-primary has-[[data-state=checked]]:bg-secondary/50">
											<RadioGroupItem id={id} value={value} className="mt-0.5" />
											<div className="min-w-0">
												<FieldLabel htmlFor={id}>{value === "yes" ? "Yes" : "No"}</FieldLabel>
												<FieldDescription>{value === "yes" ? "A client is named, or someone could tell who the client is." : "Nothing in it identifies a client."}</FieldDescription>
											</div>
										</div>
									);
								})}
							</RadioGroup>
						</FieldSet>
						<p aria-live="polite" className="rounded-lg bg-secondary/60 px-3 py-2 text-sm">
							{done ? (answer === "yes" ? "Sent for approval." : "Published.") : answer ? OUTCOME[answer].text : "Choose an answer to see what happens next."}
						</p>
						{error ? (
						<FieldError role="alert">{error}</FieldError>
						) : null}
						<div className="flex flex-wrap justify-end gap-2">
							<Button type="button" variant="outline" disabled={pending || done} onClick={() => onOpenChange(false)}>
								Cancel
							</Button>
							<Button type="button" disabled={!answer || pending || done} onClick={confirm}>
								{pending ? "Working..." : answer ? OUTCOME[answer].label : "Publish"}
							</Button>
						</div>
					</>
				)}
			</div>
		</Modal>
	);
}

type FlagProps = { open: boolean; onOpenChange: (open: boolean) => void; itemId: string };

/** For a published item: it now includes client data, so it goes back to a moderator and is hidden until they approve it. */
export function ClientDataDialog({ open, onOpenChange, itemId }: FlagProps) {
	const router = useRouter();
	const [error, setError] = useState("");
	const [pending, startTransition] = useTransition();

	const confirm = () =>
		startTransition(async () => {
			setError("");
			try {
				await flagClientDataAction({ itemId });
				onOpenChange(false);
				router.refresh();
			} catch (e) {
				setError(actionErrorMessage(e, "Could not send it for approval. Reload the page and try again."));
			}
		});

	return (
		<Modal open={open} onOpenChange={onOpenChange} locked={pending} labelledBy="flag-title">
			<div className="grid gap-4 p-5">
				<DialogTitle id="flag-title">
					Hide this and send it for approval?
				</DialogTitle>
				<p className="text-sm">
					If this item now includes client names or client data, it goes back to a library moderator for approval. It is hidden from other members until a moderator approves it. You can keep editing it meanwhile.
				</p>
				{error ? (
					<FieldError role="alert">{error}</FieldError>
				) : null}
				<div className="flex flex-wrap justify-end gap-2">
					<Button type="button" variant="outline" disabled={pending} onClick={() => onOpenChange(false)}>
						Cancel
					</Button>
					<Button type="button" disabled={pending} onClick={confirm}>
						{pending ? "Working..." : "Hide and send for approval"}
					</Button>
				</div>
			</div>
		</Modal>
	);
}
