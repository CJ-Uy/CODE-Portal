"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useCallback, useEffect, useMemo, useRef, useState, useTransition } from "react";
import { Check, CircleAlert, Code2, FlaskConical, LayoutList, Send } from "lucide-react";
import { AdminIntro } from "@/components/portal/admin-intro";
import { AudiencePicker, ruleLabel } from "@/components/email/audience-picker";
import { TemplatePicker } from "@/components/email/template-picker";
import { BlockEditor, Segmented, type EventOption, type PreviewPerson } from "@/components/email/block-editor";
import { HtmlEditor } from "@/components/email/html-editor";
import { TaggedField } from "@/components/email/tagged-field";
import { Button } from "@/components/codeponents/button";
import { Field, FieldDescription, FieldLabel, FieldLegend, FieldSet } from "@/components/codeponents/field";
import { Select } from "@/components/codeponents/select";
import { useToast } from "@/components/codeponents/toast";
import type { AudienceOptions, AudiencePreview, PersonalizationPreview } from "@/db/repositories/email-campaigns";
import { toLocalInput } from "@/lib/date-slots";
import type { Audience, EmailBlock, EmailCampaignStatus } from "@/lib/email/types";
import { newHtmlBlock } from "@/lib/email/blocks";
import { htmlBodyOf } from "@/lib/email/html";
import { knownVariables, usedMergeTags, type MergeOverrides, type MergeSheet } from "@/lib/email/merge";
import { blocksToHtml } from "@/lib/email/render";
import { cn } from "@/lib/utils";
import { saveCampaignAction, scheduleCampaignAction, testSendAction } from "./actions";
import { useAutosave } from "./use-autosave";
import { Personalization } from "./personalization";

export type ComposerProps = {
	initial: {
		id: string | null;
		templateId: string | null;
		categoryId: string | null;
		senderId: string | null;
		subject: string;
		preheader: string;
		blocks: EmailBlock[];
		audience: Audience;
		mergeOverrides: MergeOverrides;
		mergeSheet: MergeSheet | null;
		status: EmailCampaignStatus;
		scheduledAt: Date | null;
	};
	senders: { id: string; address: string; displayName: string }[];
	categories: { id: string; name: string; required: boolean; defaultSenderId: string | null }[];
	templates: { id: string; name: string; description?: string; categoryId: string | null; subject: string; preheader: string; blocks: EmailBlock[] }[];
	options: AudienceOptions;
	memberLabels: Record<string, string>;
	events: EventOption[];
	people: PreviewPerson[];
	baseUrl: string;
};

const MANILA = new Intl.DateTimeFormat("en", { timeZone: "Asia/Manila", month: "short", day: "numeric", hour: "numeric", minute: "2-digit" });

/** Parses the datetime-local value once so render never formats an Invalid Date (the input can be cleared). */
function parseAt(at: string): { date: Date | null; label: string } {
	const date = /^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}$/.test(at) ? new Date(`${at}:00+08:00`) : null;
	return date && !Number.isNaN(date.getTime()) ? { date, label: MANILA.format(date) } : { date: null, label: "Pick a time" };
}

function Step({ n, title, done, summary, children, open, onToggle }: { n: number; title: string; done: boolean; summary: string; children: React.ReactNode; open: boolean; onToggle: () => void }) {
	return (
		<section className="rounded-xl border border-border bg-card">
			<button type="button" onClick={onToggle} aria-expanded={open} className="flex w-full min-w-0 items-center gap-3 rounded-xl p-4 text-left focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-inset">
				<span
					className={cn(
						"grid size-7 shrink-0 place-items-center rounded-full border text-sm tabular-nums transition-colors duration-200",
						done ? "border-primary bg-primary text-primary-foreground" : "border-border text-muted-foreground",
					)}
					aria-hidden
				>
					{done ? <Check className="check-pop size-4" /> : n}
				</span>
				<span className="grid min-w-0 flex-1">
					<span className="font-medium">{title}</span>
					{!open ? <span className="min-w-0 truncate text-sm text-muted-foreground">{summary}</span> : null}
				</span>
				<span className="shrink-0 text-sm text-accent">{open ? "Done" : "Edit"}</span>
			</button>
			{/* Always mounted so children keep their state (audience preview, hand-picked labels) while the step is closed. */}
			<div hidden={!open} className={cn("border-t border-border p-4", open && "row-enter")}>
				{children}
			</div>
		</section>
	);
}

export function Composer(props: ComposerProps) {
	const { initial, senders, categories, templates, options, memberLabels, events, people, baseUrl } = props;
	const router = useRouter();
	const toast = useToast();
	const dialogRef = useRef<HTMLDialogElement>(null);
	const mounted = useRef(true);
	const lockedRef = useRef(false); // once the send is being scheduled, a late autosave must not reset it to draft
	const statusRef = useRef(initial.status); // server-side status as of the last save
	const idRef = useRef(initial.id); // set synchronously so a trailing save never inserts a second row
	const [templateId, setTemplateId] = useState(initial.templateId);
	const [categoryId, setCategoryId] = useState(initial.categoryId);
	const [senderId, setSenderId] = useState(initial.senderId);
	const [subject, setSubject] = useState(initial.subject);
	const [preheader, setPreheader] = useState(initial.preheader);
	const [blocks, setBlocks] = useState(initial.blocks);
	const [audience, setAudience] = useState(initial.audience);
	const [mergeOverrides, setMergeOverrides] = useState(initial.mergeOverrides);
	const [mergeSheet, setMergeSheet] = useState(initial.mergeSheet);
	const tags = useMemo(() => usedMergeTags(`${subject} ${preheader} ${JSON.stringify(blocks)}`), [subject, preheader, blocks]);
	const unfilled = useMemo(() => {
		const known = knownVariables(mergeSheet, mergeOverrides);
		return tags.filter((tag) => !known.has(tag));
	}, [tags, mergeSheet, mergeOverrides]);
	const htmlSource = htmlBodyOf(blocks);
	// The body you switched away from, so switching back within this visit restores it.
	const stash = useRef<{ blocks: EmailBlock[]; html: EmailBlock[] }>({ blocks: [], html: [] });
	const fields = mergeSheet?.columns ?? [];
	const [preview, setPreview] = useState<AudiencePreview | null>(null);
	const [personalization, setPersonalization] = useState<{ key: string; preview: PersonalizationPreview } | null>(null);
	const personalizationKey = JSON.stringify([audience, categoryId, tags, mergeOverrides, mergeSheet?.importedAt ?? null]);
	const personalizationPreview = personalization?.key === personalizationKey ? personalization.preview : null;
	const onPersonalization = useCallback((preview: PersonalizationPreview) => setPersonalization({ key: personalizationKey, preview }), [personalizationKey]);
	const [labels, setLabels] = useState(memberLabels);
	const [timing, setTiming] = useState<"now" | "at">(initial.scheduledAt ? "at" : "now");
	const [at, setAt] = useState(() => (initial.scheduledAt ? toLocalInput(initial.scheduledAt) : toLocalInput(new Date(Date.now() + 24 * 60 * 60_000)).slice(0, 11) + "09:00"));
	const [open, setOpen] = useState<number | null>(initial.id ? null : 1);
	const [sent, setSent] = useState(false);
	const [pending, startTransition] = useTransition();
	const category = categories.find((c) => c.id === categoryId) ?? null;
	const sender = senders.find((s) => s.id === senderId) ?? null;

	const value = useMemo(
		() => ({ templateId, categoryId, senderId, subject, preheader, blocks, audience, mergeOverrides, mergeSheet }),
		[templateId, categoryId, senderId, subject, preheader, blocks, audience, mergeOverrides, mergeSheet],
	);
	const save = async (v: typeof value) => {
		if (lockedRef.current) return true;
		const result = await saveCampaignAction({ id: idRef.current ?? undefined, ...v });
		if (!result.ok) {
			toast({ message: result.error });
			return false;
		}
		statusRef.current = result.data.status;
		if (!idRef.current) {
			idRef.current = result.data.id;
			// An unmount flush can finish the first insert after the user left; don't rewrite their new URL.
			if (mounted.current && window.location.pathname.endsWith("/email/new")) window.history.replaceState(null, "", `/portal/admin/email/sends/${result.data.id}/edit`);
		}
		return true;
	};
	const { state, flush } = useAutosave(value, save);

	useEffect(() => {
		mounted.current = true;
		return () => {
			mounted.current = false;
		};
	}, []);

	// Adjust state during render (not in an effect) so the category's default sender is applied without a cascading render.
	if (category?.defaultSenderId && !senderId) setSenderId(category.defaultSenderId);

	const checks = {
		sender: Boolean(sender && category),
		audience: audience.include.length > 0 && (preview?.willReceive ?? 0) > 0,
		subject: subject.trim().length > 0,
		content: blocks.length > 0 && htmlSource?.trim() !== "",
	};
	const when = parseAt(at);
	const whenOk = timing === "now" || (when.date !== null && at > toLocalInput(new Date()));
	const ready = checks.sender && checks.audience && checks.subject && checks.content && whenOk && unfilled.length === 0;
	const labelOf = (r: Audience["include"][number]) => ruleLabel(r, options, labels);
	const audienceSummary = audience.include.length ? audience.include.map(labelOf).join(", ") : "No one yet";
	const everyGroup = audience.match === "all" && audience.include.filter((r) => r.kind !== "member" && r.kind !== "emails").length > 1;
	const outsideCount = preview?.outsideCount ?? 0;
	const toLine = `${audienceSummary}${everyGroup ? " (matching every group)" : ""}${audience.exclude.length ? `. Except: ${audience.exclude.map(labelOf).join(", ")}` : ""}`;
	const whenLabel = timing === "now" ? "Now (you have 2 minutes to undo)" : when.date ? `${when.label} Manila time` : when.label;
	const primaryLabel = timing === "now" ? `Send to ${preview?.willReceive ?? 0} ${outsideCount > 0 ? "people" : "members"}` : when.date ? `Schedule for ${when.label}` : when.label;

	const footer = useMemo(
		() => ({
			categoryName: category?.name ?? "CODE",
			required: category?.required ?? true,
			archiveUrl: `${baseUrl}/portal/mail`,
			preferencesUrl: `${baseUrl}/portal/mail/preferences`,
			unsubscribeUrl: category && !category.required ? `${baseUrl}/unsubscribe` : null,
		}),
		[category, baseUrl],
	);

	const onLabel = (memberId: string, name: string) => setLabels((l) => ({ ...l, [memberId]: name }));

	const setMode = (mode: "blocks" | "html") => {
		if ((mode === "html") === (htmlSource !== null)) return;
		if (mode === "html") {
			stash.current.blocks = blocks;
			setBlocks(stash.current.html.length ? stash.current.html : [newHtmlBlock(blocks.length ? blocksToHtml(blocks, baseUrl) : "")]);
		} else {
			stash.current.html = blocks;
			setBlocks(stash.current.blocks);
		}
	};
	// Sample people show sheet columns too: their own row when the sheet has one, else the first row.
	const previewPeople = useMemo<PreviewPerson[]>(() => {
		const first = mergeSheet ? Object.values(mergeSheet.rows)[0] : undefined;
		return people.map((p) => {
			const row = mergeSheet?.rows[p.values.email.toLowerCase()] ?? first ?? {};
			const values = { ...p.values };
			for (const [name, value] of Object.entries(row)) if (value.trim() || !(name in values)) values[name] = value;
			return { label: p.label, values };
		});
	}, [people, mergeSheet]);

	const applyTemplate = (t: ComposerProps["templates"][number]) => {
		setTemplateId(t.id.startsWith("starter:") ? null : t.id);
		setSubject(t.subject);
		setPreheader(t.preheader);
		setBlocks(t.blocks);
		if (t.categoryId) setCategoryId(t.categoryId);
		toast({ message: `Started from ${t.name}.` });
	};

	const testSend = () =>
		startTransition(async () => {
			const result = await testSendAction({ subject, preheader, blocks, categoryId, senderId, mergeOverrides, mergeSheet });
			toast({ message: result.ok ? `Test sent to ${result.data.to}.` : result.error });
		});

	const confirm = () =>
		startTransition(async () => {
			let ok = await flush(value);
			// Autosave never fires for an untouched email, so save directly when nothing is stored yet (opened from a
			// template) or the stored copy is still "scheduled" (saving returns it to draft, which scheduling requires).
			if (ok && (!idRef.current || statusRef.current === "scheduled")) ok = await save(value);
			const campaignId = idRef.current;
			if (!ok || !campaignId) return;
			lockedRef.current = true;
			const result = await scheduleCampaignAction(campaignId, timing === "now" ? { mode: "now" } : { mode: "at", local: at });
			if (!result.ok) {
				lockedRef.current = false;
				return toast({ message: result.error });
			}
			setSent(true);
			window.setTimeout(() => router.push(`/portal/admin/email/sends/${campaignId}`), 650);
		});

	const toggle = (n: number) => setOpen((o) => (o === n ? null : n));
	const saveLabel = state === "saving" ? "Saving..." : state === "saved" ? "Draft saved" : state === "error" ? "Not saved" : "";

	return (
		<div className="grid gap-5 pb-24 lg:pb-0">
			<AdminIntro title={initial.id ? "Edit email" : "New email"} whoFor="Choose a sender, recipients and content, send yourself a test, then review before sending" effect="Changes save automatically as a draft" />
			<p className="flex items-start gap-2 rounded-lg border border-[#90B4CC] bg-secondary/50 p-3 text-sm">
				<CircleAlert className="mt-0.5 size-4 shrink-0" aria-hidden />
				<span className="min-w-0">
					Send yourself a test before sending. Ateneo&rsquo;s Gmail can put emails that read like a sign-in or inbox prompt in Spam, even when they show as sent. If your test lands in Spam, change the wording and test again.
				</span>
			</p>
			<div className="flex justify-end">
				<span aria-live="polite" className="text-sm text-muted-foreground">
					{saveLabel}
				</span>
			</div>
			{initial.status === "scheduled" ? (
				<p className="flex items-start gap-2 rounded-lg border border-[#90B4CC] bg-secondary/50 p-3 text-sm">
					<CircleAlert className="mt-0.5 size-4 shrink-0" aria-hidden />
					Editing moves this email back to drafts. Schedule it again when you are done.
				</p>
			) : null}

			<div className="grid gap-5 lg:grid-cols-[minmax(0,1fr)_320px]">
				<div className="grid min-w-0 content-start gap-3">
					{!initial.id && templates.length > 0 && blocks.length === 0 ? (
						<TemplatePicker
							templates={templates}
							baseUrl={baseUrl}
							footer={footer}
							onPick={(id) => {
								const picked = templates.find((t) => t.id === id);
								if (picked) applyTemplate(picked);
							}}
						/>
					) : null}

					<Step n={1} title="Sender and category" done={checks.sender} open={open === 1} onToggle={() => toggle(1)} summary={sender && category ? `${sender.displayName} · ${category.name}` : "Not set"}>
						<div className="grid items-start gap-4 sm:grid-cols-2">
						<Field>
							<FieldLabel htmlFor="campaign-category">Category</FieldLabel>
							<Select id="campaign-category" value={categoryId ?? ""} onChange={(e) => setCategoryId(e.target.value || null)}>
									<option value="">Choose</option>
									{categories.map((c) => (
										<option key={c.id} value={c.id}>
											{c.name}
											{c.required ? " (required)" : ""}
										</option>
									))}
							</Select>
							<FieldDescription>
									{category ? (category.required ? "Every member in the audience gets this." : "Members who turned this off are skipped.") : "Every email needs a category."}
							</FieldDescription>
						</Field>
						<Field>
							<FieldLabel htmlFor="campaign-sender">From</FieldLabel>
							<Select id="campaign-sender" value={senderId ?? ""} onChange={(e) => setSenderId(e.target.value || null)}>
									<option value="">Choose</option>
									{senders.map((s) => (
										<option key={s.id} value={s.id}>
											{s.displayName} ({s.address})
										</option>
									))}
							</Select>
						</Field>
						</div>
						{senders.length === 0 || categories.length === 0 ? (
							<p className="mt-3 text-sm text-muted-foreground">
								Add a sender and a category in{" "}
								<Link href="/portal/admin/email/settings" className="text-accent underline">
									Senders & categories
								</Link>{" "}
								first.
							</p>
						) : null}
					</Step>

					<Step n={2} title="Audience" done={checks.audience} open={open === 2} onToggle={() => toggle(2)} summary={`${audienceSummary}${preview ? ` · ${preview.willReceive} will receive` : ""}`}>
						<AudiencePicker value={audience} onChange={setAudience} options={options} memberLabels={labels} onLabel={onLabel} categoryId={categoryId} categoryName={category?.name ?? null} onPreview={setPreview} />
					</Step>

					<Step n={3} title="Subject and preview text" done={checks.subject} open={open === 3} onToggle={() => toggle(3)} summary={subject || "No subject"}>
						<div className="grid gap-4">
							<TaggedField label="Subject" value={subject} onChange={setSubject} maxLength={200} placeholder="This week at CODE" />
							<TaggedField label="Preview text" value={preheader} onChange={setPreheader} maxLength={200} hint="Shown after the subject in most inboxes." />
						</div>
					</Step>

					<Step n={4} title="Content" done={checks.content} open={open === 4} onToggle={() => toggle(4)} summary={htmlSource !== null ? `HTML · ${(new TextEncoder().encode(htmlSource).length / 1000).toFixed(1)} KB` : blocks.length ? `${blocks.length} blocks` : "Empty"}>
						<div className="grid gap-4">
							<div className="flex flex-wrap items-center gap-x-3 gap-y-2">
								<Segmented
									label="Email body"
									value={htmlSource !== null ? "html" : "blocks"}
									onChange={setMode}
									options={[
										{ value: "blocks", label: <><LayoutList className="size-3.5" aria-hidden /> Blocks</> },
										{ value: "html", label: <><Code2 className="size-3.5" aria-hidden /> HTML</> },
									]}
								/>
								<span className="text-xs text-muted-foreground">{htmlSource !== null ? "Your own HTML and CSS, checked and cleaned for inboxes." : "CODE's layout. Switch to HTML to paste your own design."}</span>
							</div>
							{unfilled.length ? (
								<p role="alert" className="flex items-start gap-2 rounded-lg border border-[#90B4CC] bg-secondary/50 p-3 text-sm">
									<CircleAlert className="mt-0.5 size-4 shrink-0" aria-hidden />
									<span className="min-w-0 [overflow-wrap:anywhere]">Nothing fills {unfilled.map((t) => `{{${t}}}`).join(", ")} yet. Import a sheet with {unfilled.length === 1 ? "that column" : "those columns"} in Personalization, or fix the name.</span>
								</p>
							) : null}
							{htmlSource !== null ? (
								<HtmlEditor
									html={htmlSource}
									onChange={(html) => setBlocks((current) => [{ ...current[0], type: "html", props: { html } } as EmailBlock])}
									subject={subject}
									preheader={preheader}
									baseUrl={baseUrl}
									footer={footer}
									people={previewPeople}
									fields={fields}
									sheetNote={fields.length ? `Columns from ${mergeSheet?.name ?? "your sheet"} are listed last.` : "Import a sheet in Personalization to add its columns as fields."}
									layout="compact"
								/>
							) : (
								<BlockEditor blocks={blocks} onChange={setBlocks} baseUrl={baseUrl} footer={footer} people={previewPeople} events={events} layout="compact" fields={fields} />
							)}
						</div>
					</Step>

					<Step n={5} title="Personalization" done={!unfilled.length && (!tags.length || personalizationPreview?.missingCount === 0)} open={open === 5} onToggle={() => toggle(5)} summary={[mergeSheet ? `Sheet: ${Object.keys(mergeSheet.rows).length} rows` : null, tags.length ? `${tags.length} merge fields${personalizationPreview ? ` · ${personalizationPreview.missingCount} recipients with missing fields` : " · check recipients"}` : "No merge fields used"].filter(Boolean).join(" · ")}>
						<Personalization key={JSON.stringify([audience, categoryId])} audience={audience} categoryId={categoryId} tags={tags} overrides={mergeOverrides} onChange={setMergeOverrides} sheet={mergeSheet} onSheetChange={setMergeSheet} onPreview={onPersonalization} subject={subject} preheader={preheader} blocks={blocks} baseUrl={baseUrl} footer={footer} />
					</Step>

					<Step n={6} title="When" done open={open === 6} onToggle={() => toggle(6)} summary={whenLabel}>
						<FieldSet className="gap-2">
							<FieldLegend className="sr-only">When to send</FieldLegend>
							{(["now", "at"] as const).map((mode) => (
								<label key={mode} className="flex cursor-pointer items-start gap-3 rounded-lg border border-border p-3 transition-colors has-[:checked]:border-primary has-[:checked]:bg-secondary/50">
									<input type="radio" name="timing" checked={timing === mode} onChange={() => setTiming(mode)} className="mt-1 accent-[#06192F]" />
									<span className="grid gap-2">
										<span className="font-medium">{mode === "now" ? "Send now" : "Schedule"}</span>
										{mode === "now" ? (
											<span className="text-sm text-muted-foreground">Starts in 2 minutes. You can undo until then.</span>
										) : (
										<Field>
											<FieldLabel className="sr-only" htmlFor="campaign-send-time">Send date and time, Manila time</FieldLabel>
											<input
												id="campaign-send-time"
												type="datetime-local"
												value={at}
												min={toLocalInput(new Date())}
												onChange={(e) => setAt(e.target.value)}
												disabled={timing !== "at"}
												className="h-9 rounded-md border border-input bg-background px-3 text-sm disabled:opacity-50"
											/>
										</Field>
										)}
									</span>
								</label>
							))}
						</FieldSet>
					</Step>
				</div>

				<aside className="hidden content-start gap-3 lg:sticky lg:top-6 lg:grid lg:self-start">
					<div className="grid gap-3 rounded-xl border border-border bg-card p-4">
						<dl className="grid gap-2 text-sm">
							{[
								["From", sender ? sender.displayName : "Not set"],
								["To", preview ? `${preview.willReceive} ${outsideCount > 0 ? "people" : "members"}` : "No one yet"],
								["Category", category ? `${category.name}${category.required ? " (required)" : ""}` : "Not set"],
								["When", timing === "now" ? "Now" : when.label],
							].map(([term, detail]) => (
								<div key={term} className="flex min-w-0 justify-between gap-3">
									<dt className="text-muted-foreground">{term}</dt>
									<dd className="min-w-0 truncate text-right font-medium">{detail}</dd>
								</div>
							))}
						</dl>
						<Button variant="outline" onClick={testSend} disabled={pending || !checks.content}>
							<FlaskConical />
							Send me a test
						</Button>
						<Button onClick={() => dialogRef.current?.showModal()} disabled={!ready || pending}>
							<Send />
							Review and send
						</Button>
						{!ready ? <p className="text-xs text-muted-foreground">{unfilled.length ? `Fill or remove ${unfilled.map((t) => `{{${t}}}`).join(", ")} to send.` : "Choose a sender and audience, then add a subject and content to send."}</p> : null}
					</div>
				</aside>
			</div>

			<div className="fixed inset-x-0 bottom-20 z-30 flex items-center gap-2 border-t border-border bg-background/95 px-4 py-3 backdrop-blur lg:hidden">
				<span className="min-w-0 flex-1 truncate text-sm">
					<span className="font-medium tabular-nums">{preview?.willReceive ?? 0}</span> will receive
				</span>
				<Button variant="outline" size="sm" onClick={testSend} disabled={pending || !checks.content}>
					<FlaskConical />
					Test
				</Button>
				<Button size="sm" onClick={() => dialogRef.current?.showModal()} disabled={!ready || pending}>
					<Send />
					Review
				</Button>
			</div>

			<dialog ref={dialogRef} onCancel={(e) => { if (pending || sent) e.preventDefault(); }} className="email-dialog m-auto w-[min(92vw,30rem)] rounded-xl border border-border bg-card p-0 text-card-foreground shadow-xl">
				<div className="grid gap-4 p-5">
					<h2 className="font-heading font-normal text-code-group leading-7 tracking-normal text-code-ink">Send this email?</h2>
					<dl className="grid gap-2 text-sm">
						{[
							["From", sender ? `${sender.displayName} <${sender.address}>` : ""],
							["Category", category ? `${category.name} (${category.required ? "required, reaches everyone" : "optional"})` : ""],
							["To", toLine],
							["Recipients", `${preview?.willReceive ?? 0}${preview?.optedOut.length ? ` (${preview.optedOut.length} opted out are skipped)` : ""}`],
							...(outsideCount > 0 ? [["Outside CODE", `${outsideCount} ${outsideCount === 1 ? "address gets" : "addresses get"} no archive or unsubscribe link`]] : []),
							["Subject", subject],
							["When", whenLabel],
						].map(([term, detail]) => (
							<div key={term} className="grid grid-cols-[6rem_minmax(0,1fr)] gap-2">
								<dt className="text-muted-foreground">{term}</dt>
								<dd className="min-w-0 [overflow-wrap:anywhere]">{detail}</dd>
							</div>
						))}
					</dl>
					{tags.length ? <div className="grid gap-2 border-y border-border py-3 text-sm"><p>{personalizationPreview ? `${personalizationPreview.total} recipients checked. ${personalizationPreview.missingCount} have missing merge fields and will use the values shown in their preview.` : "Recipient merge fields have not been checked yet."}</p>{personalizationPreview?.sheet ? <p>{`Sheet: ${personalizationPreview.sheet.matched} of ${personalizationPreview.sheet.rows} rows match a recipient. ${personalizationPreview.sheet.withoutRow} recipients have no row.`}</p> : null}<Button variant="outline" size="sm" className="w-fit" onClick={() => { dialogRef.current?.close(); setOpen(5); }}>Review personalization</Button></div> : null}
					<div className="flex flex-wrap justify-end gap-2">
						<Button variant="ghost" onClick={() => dialogRef.current?.close()} disabled={pending || sent}>
							Keep editing
						</Button>
						<Button onClick={confirm} disabled={pending || sent} className="min-w-44 transition-[background-color,min-width] duration-200">
							{sent ? <Check className="check-pop" /> : <Send />}
							{sent ? (timing === "now" ? "Queued" : "Scheduled") : primaryLabel}
						</Button>
					</div>
				</div>
			</dialog>
		</div>
	);
}
