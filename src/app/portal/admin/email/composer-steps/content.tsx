"use client";

import dynamic from "next/dynamic";
import { useRef } from "react";
import { CircleAlert, Code2, LayoutList } from "lucide-react";
import { EditorLoadingFallback } from "@/components/email/editor-loading";
import { Segmented } from "@/components/email/segmented";
import type { EventOption, PreviewPerson } from "@/components/email/block-editor";
import type { SheetField } from "@/components/email/tagged-field";
import { newHtmlBlock } from "@/lib/email/blocks";
import { htmlBodyOf } from "@/lib/email/html";
import type { MergeSheet } from "@/lib/email/merge";
import { blocksToHtml } from "@/lib/email/render";
import type { FooterInput } from "@/lib/email/render";
import type { EmailBlock } from "@/lib/email/types";

const BlockEditor = dynamic(
	() => import("@/components/email/block-editor").then((module) => module.BlockEditor),
	{ loading: () => <EditorLoadingFallback layout="compact" /> },
);
const HtmlEditor = dynamic(
	() => import("@/components/email/html-editor").then((module) => module.HtmlEditor),
	{ loading: () => <EditorLoadingFallback layout="compact" /> },
);

export function ContentStep({
	blocks,
	setBlocks,
	subject,
	preheader,
	baseUrl,
	footer,
	people,
	events,
	fields,
	mergeSheet,
	unfilled,
}: {
	blocks: EmailBlock[];
	setBlocks: (blocks: EmailBlock[]) => void;
	subject: string;
	preheader: string;
	baseUrl: string;
	footer: FooterInput;
	people: PreviewPerson[];
	events: EventOption[];
	fields: SheetField[];
	mergeSheet: MergeSheet | null;
	unfilled: string[];
}) {
	const htmlSource = htmlBodyOf(blocks);
	const stash = useRef<{ blocks: EmailBlock[]; html: EmailBlock[] }>({ blocks: [], html: [] });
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
	const sheetNote = fields.length
		? "Columns from " + (mergeSheet?.name ?? "your sheet") + " are listed last."
		: "Import a sheet in Personalization to add its columns as fields.";

	return (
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
					<span className="min-w-0 [overflow-wrap:anywhere]">Nothing fills {unfilled.map((tag) => "{{" + tag + "}}").join(", ")} yet. Import a sheet with {unfilled.length === 1 ? "that column" : "those columns"} in Personalization, or fix the name.</span>
				</p>
			) : null}
			{htmlSource !== null ? (
				<HtmlEditor
					html={htmlSource}
					onChange={(html) => setBlocks([{ ...blocks[0], type: "html", props: { html } } as EmailBlock])}
					subject={subject}
					preheader={preheader}
					baseUrl={baseUrl}
					footer={footer}
					people={people}
					fields={fields}
					sheetNote={sheetNote}
					layout="compact"
				/>
			) : (
				<BlockEditor blocks={blocks} onChange={setBlocks} baseUrl={baseUrl} footer={footer} people={people} events={events} layout="compact" fields={fields} />
			)}
		</div>
	);
}
