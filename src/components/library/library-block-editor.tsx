"use client";

import { useCallback, useEffect, useId, useRef, useState } from "react";
import {
	ArrowDown, ArrowUp, BookMarked, Bold, Code, Copy, GripVertical, Heading, Image as ImageIcon, Info, Italic, Link2,
	List, ListOrdered, Minus, Quote, Redo2, Trash2, Type, Undo2,
} from "lucide-react";
import { libraryBlockSchema, newLibraryBlock, type LibraryBlock } from "@/lib/library/blocks";
import { itemsToText, textToItems, wrapSelection, type InlineMark } from "@/lib/library/inline-edit";
import { Button } from "@/components/codeponents/button";
import { Card } from "@/components/codeponents/card";
import { Field, FieldDescription, FieldError, FieldLabel } from "@/components/codeponents/field";
import { Input } from "@/components/codeponents/input";
import { NativeSelect } from "@/components/codeponents/native-select";
import { Textarea } from "@/components/codeponents/textarea";
import { cn } from "@/lib/utils";
import { isBlankBlock } from "@/lib/library/block-view";
import { LibraryBlockView } from "./library-blocks";

type ItemOption = { id: string; title: string };
type Props = {
	/** The library item being written; image uploads are filed under it. */
	itemId: string;
	blocks: LibraryBlock[];
	onChange: (blocks: LibraryBlock[]) => void;
	/** Items a page may embed. */
	itemPicker: ItemOption[];
	/** Tells the page when an image upload is in flight, so it can hold its autosave until the upload settles. */
	onUploadingChange?: (uploading: boolean) => void;
};

// Image, item and link blocks need a value that only exists after an upload, a pick
// or a valid address. They get a side-panel form and join the page once it is complete.
type Composer = "image" | "item" | "link";
type PaletteEntry = { key: string; label: string; icon: typeof Type } & ({ make: () => LibraryBlock } | { compose: Composer });

function numberedList(): LibraryBlock {
	const block = newLibraryBlock("list");
	return block.type === "list" ? { ...block, props: { ...block.props, ordered: true } } : block;
}

const PALETTE: PaletteEntry[] = [
	{ key: "heading", label: "Heading", icon: Heading, make: () => newLibraryBlock("heading") },
	{ key: "text", label: "Text", icon: Type, make: () => newLibraryBlock("text") },
	{ key: "bulleted", label: "Bulleted list", icon: List, make: () => newLibraryBlock("list") },
	{ key: "numbered", label: "Numbered list", icon: ListOrdered, make: numberedList },
	{ key: "quote", label: "Quote", icon: Quote, make: () => newLibraryBlock("quote") },
	{ key: "callout", label: "Callout", icon: Info, make: () => newLibraryBlock("callout") },
	{ key: "code", label: "Code", icon: Code, make: () => newLibraryBlock("code") },
	{ key: "image", label: "Image", icon: ImageIcon, compose: "image" },
	{ key: "divider", label: "Divider", icon: Minus, make: () => newLibraryBlock("divider") },
	{ key: "item", label: "Library item", icon: BookMarked, compose: "item" },
	{ key: "link", label: "Link card", icon: Link2, compose: "link" },
];

const TYPE_LABELS: Record<LibraryBlock["type"], string> = {
	heading: "heading", text: "text", list: "list", quote: "quote", callout: "callout", code: "code",
	image: "image", divider: "divider", item: "library item", link: "link card",
};

const MARKS: { mark: InlineMark; label: string; icon: typeof Bold }[] = [
	{ mark: "bold", label: "Bold", icon: Bold },
	{ mark: "italic", label: "Italic", icon: Italic },
	{ mark: "link", label: "Link", icon: Link2 },
];

const MAX_BLOCKS = 300; // matches libraryBlocksSchema
const MAX_IMAGE_BYTES = 10 * 1024 * 1024; // matches the library_image upload rule
const NO_EMBEDS = new Map<string, never>();
const IMAGE_ACCEPT = "image/png,image/jpeg,image/webp,image/gif";
// Tailwind's xl breakpoint. From here up the side panel sits beside the canvas; below it, under the canvas.
const SIDE_BY_SIDE = "(min-width: 1280px)";
const NETWORK_ERROR = "Could not reach the server. Check your connection and try again.";

/** Same test the saved block gets, so the editor and the schema never disagree. */
const isHttpsUrl = (value: string) => libraryBlockSchema.safeParse({ id: "check", type: "link", props: { url: value, title: "" } }).success;

function Segmented<T extends string | number | boolean>({ value, options, onChange, label }: { value: T; options: { value: T; label: string }[]; onChange: (v: T) => void; label: string }) {
	return (
		<div role="radiogroup" aria-label={label} className="inline-flex max-w-full flex-wrap rounded-lg border border-border bg-background p-0.5">
			{options.map((option) => (
				<Button
					key={String(option.value)}
					type="button"
					variant={option.value === value ? "default" : "ghost"}
					size="sm"
					role="radio"
					aria-checked={option.value === value}
					onClick={() => onChange(option.value)}
					className="h-auto min-h-8 px-2.5 py-1 text-sm"
				>
					{option.label}
				</Button>
			))}
		</div>
	);
}

/** A text field with a Bold / Italic / Link toolbar that wraps the selection in the library markup. */
function InlineField({ label, value, onChange, multiline = false, rows = 4, maxLength, hint, toolbar = true }: {
	label: string;
	value: string;
	onChange: (value: string) => void;
	multiline?: boolean;
	rows?: number;
	maxLength?: number;
	hint?: string;
	toolbar?: boolean;
}) {
	const id = useId();
	const ref = useRef<HTMLInputElement & HTMLTextAreaElement>(null);
	const apply = (mark: InlineMark) => {
		const el = ref.current;
		if (!el) return;
		const result = wrapSelection(value, el.selectionStart ?? value.length, el.selectionEnd ?? value.length, mark);
		if (maxLength && result.value.length > maxLength) return;
		onChange(result.value);
		requestAnimationFrame(() => {
			el.focus();
			el.setSelectionRange(result.start, result.end);
		});
	};
	return (
		<Field className="gap-2">
			<div className="flex items-center justify-between gap-2">
				<FieldLabel htmlFor={id}>{label}</FieldLabel>
				{toolbar ? (
					<div role="group" aria-label={`${label} formatting`} className="flex gap-0.5">
						{MARKS.map(({ mark, label: markLabel, icon: Icon }) => (
							<Button
								key={mark}
								type="button"
								variant="ghost"
								size="icon"
								aria-label={markLabel}
								title={markLabel}
								onMouseDown={(e) => e.preventDefault()} // keep the selection in the field
								onClick={() => apply(mark)}
								className="h-8 w-8"
							>
								<Icon className="size-4" aria-hidden />
							</Button>
						))}
					</div>
				) : null}
			</div>
			{multiline ? (
				<Textarea id={id} ref={ref} rows={rows} maxLength={maxLength} value={value} onChange={(e) => onChange(e.target.value)} />
			) : (
				<Input id={id} ref={ref} maxLength={maxLength} value={value} onChange={(e) => onChange(e.target.value)} />
			)}
			{hint ? <FieldDescription className="text-xs leading-5">{hint}</FieldDescription> : null}
		</Field>
	);
}

function PlainField({ label, value, onChange, maxLength, multiline = false, rows = 3, hint, mono = false }: {
	label: string;
	value: string;
	onChange: (value: string) => void;
	maxLength: number;
	multiline?: boolean;
	rows?: number;
	hint?: string;
	mono?: boolean;
}) {
	const id = useId();
	return (
		<Field className="gap-2">
			<FieldLabel htmlFor={id}>{label}</FieldLabel>
			{multiline ? (
				<Textarea id={id} rows={rows} maxLength={maxLength} value={value} spellCheck={!mono} className={cn(mono && "font-mono")} onChange={(e) => onChange(e.target.value)} />
			) : (
				<Input id={id} maxLength={maxLength} value={value} spellCheck={!mono} onChange={(e) => onChange(e.target.value)} />
			)}
			{hint ? <FieldDescription className="text-xs leading-5">{hint}</FieldDescription> : null}
		</Field>
	);
}

/**
 * Address field that only passes a complete https:// address on. While the text is
 * not one yet the block keeps its last good address, so the page never holds a bad link.
 */
function UrlField({ value, onCommit }: { value: string; onCommit: (url: string) => void }) {
	const id = useId();
	const [draft, setDraft] = useState(value);
	const [seen, setSeen] = useState(value);
	if (value !== seen) {
		// The block changed underneath us (undo, redo, another block): show its address.
		setSeen(value);
		setDraft(value);
	}
	const valid = isHttpsUrl(draft);
	return (
		<Field className="gap-2">
			<FieldLabel htmlFor={id}>Link address</FieldLabel>
			<Input
				id={id}
				inputMode="url"
				maxLength={2000}
				placeholder="https://"
				value={draft}
				aria-invalid={!valid}
				onChange={(e) => {
					setDraft(e.target.value);
					if (isHttpsUrl(e.target.value)) onCommit(e.target.value.trim());
				}}
			/>
			{!valid ? <FieldError role="alert" className="text-xs leading-5">Use a link that starts with https://. The card keeps its last good address until then.</FieldError> : null}
		</Field>
	);
}

function ComposerPanel({ kind, itemPicker, uploading, uploadError, onUpload, onPickItem, onAddLink, onCancel }: {
	kind: Composer;
	itemPicker: ItemOption[];
	uploading: boolean;
	uploadError: string;
	onUpload: (file: File) => void;
	onPickItem: (itemId: string) => void;
	onAddLink: (url: string, title: string, description: string) => void;
	onCancel: () => void;
}) {
	const uploadId = useId();
	const searchId = useId();
	const urlId = useId();
	const [filter, setFilter] = useState("");
	const [url, setUrl] = useState("");
	const [title, setTitle] = useState("");
	const [description, setDescription] = useState("");
	const matches = itemPicker.filter((item) => item.title.toLowerCase().includes(filter.trim().toLowerCase()));
	const linkReady = isHttpsUrl(url) && title.trim().length > 0;

	return (
		<Card className="grid grid-cols-1 content-start gap-4 border border-border bg-card p-4 shadow-none">
			<div className="flex items-center justify-between gap-2">
				<h3 tabIndex={-1} data-panel-heading className="text-sm font-semibold outline-none">{kind === "image" ? "Add an image" : kind === "item" ? "Embed a library item" : "Add a link card"}</h3>
				<Button type="button" variant="ghost" size="sm" onClick={onCancel}>Cancel</Button>
			</div>

			{kind === "image" ? (
				<>
					<Field>
						<FieldLabel htmlFor={uploadId}>{uploading ? "Uploading image..." : "Choose an image"}</FieldLabel>
						<Input
							id={uploadId}
							type="file"
							accept={IMAGE_ACCEPT}
							disabled={uploading}
							onChange={(e) => {
								const file = e.target.files?.[0];
								if (file) onUpload(file);
								e.target.value = "";
							}}
						/>
						<FieldDescription className="text-xs leading-5">PNG, JPG, WebP or GIF, up to 10 MB. It joins the page once it uploads.</FieldDescription>
					</Field>
					{uploadError ? <FieldError role="alert">{uploadError}</FieldError> : null}
				</>
			) : null}

			{kind === "item" ? (
				<>
					<Field>
						<FieldLabel htmlFor={searchId}>Search items</FieldLabel>
						<Input id={searchId} value={filter} onChange={(e) => setFilter(e.target.value)} placeholder="Title" />
					</Field>
					{itemPicker.length === 0 ? <p className="text-sm text-muted-foreground">There are no other items to embed yet.</p> : null}
					{itemPicker.length > 0 && matches.length === 0 ? <p className="text-sm text-muted-foreground">Nothing matches that.</p> : null}
					<ul className="grid max-h-64 grid-cols-1 gap-1 overflow-y-auto">
						{matches.slice(0, 50).map((item) => (
							<li key={item.id} className="min-w-0">
								<Button type="button" variant="ghost" onClick={() => onPickItem(item.id)} className="h-auto min-h-10 w-full min-w-0 justify-start whitespace-normal px-2 py-1.5 text-left text-sm [overflow-wrap:anywhere]">
									{item.title}
								</Button>
							</li>
						))}
					</ul>
					{matches.length > 50 ? <p className="text-xs text-muted-foreground">Showing the first 50. Search to narrow the list.</p> : null}
				</>
			) : null}

			{kind === "link" ? (
				<form
					className="grid gap-4"
					onSubmit={(e) => {
						e.preventDefault();
						if (linkReady) onAddLink(url.trim(), title.trim(), description.trim());
					}}
				>
					<Field>
						<FieldLabel htmlFor={urlId}>Link address</FieldLabel>
						<Input id={urlId} inputMode="url" maxLength={2000} placeholder="https://" value={url} aria-invalid={url !== "" && !isHttpsUrl(url)} onChange={(e) => setUrl(e.target.value)} />
						{url !== "" && !isHttpsUrl(url) ? <FieldError role="alert" className="text-xs leading-5">Use a link that starts with https://</FieldError> : null}
					</Field>
					<PlainField label="Title" maxLength={200} value={title} onChange={setTitle} />
					<PlainField label="Description (optional)" maxLength={2000} multiline value={description} onChange={setDescription} />
					<Button type="submit" disabled={!linkReady}>Add link card</Button>
				</form>
			) : null}
		</Card>
	);
}

export function LibraryBlockEditor({ itemId, blocks, onChange, itemPicker, onUploadingChange }: Props) {
	const itemFieldId = useId();
	const replaceUploadId = useId();
	const [selectedId, setSelectedId] = useState<string | null>(blocks[0]?.id ?? null);
	const [past, setPast] = useState<LibraryBlock[][]>([]);
	const [future, setFuture] = useState<LibraryBlock[][]>([]);
	const [dragId, setDragId] = useState<string | null>(null);
	const [drop, setDrop] = useState<{ index: number } | null>(null);
	const [composer, setComposer] = useState<Composer | null>(null);
	const [uploading, setUploading] = useState(false);
	// Scoped to where the upload started (a block id, or "composer") so it never shows against another block.
	const [uploadError, setUploadError] = useState<{ scope: string; message: string } | null>(null);
	// Bumped to ask the side panel to take focus once the render it belongs to is in the DOM.
	const [panelFocus, setPanelFocus] = useState(0);
	// What async work (an upload finishing) should see, not what the render that started it saw.
	const latest = useRef({ blocks, selectedId, composer });
	useEffect(() => { latest.current = { blocks, selectedId, composer }; });
	useEffect(() => { onUploadingChange?.(uploading); }, [uploading, onUploadingChange]);
	const lastCommit = useRef(0);
	const canvasRef = useRef<HTMLDivElement>(null);
	const paletteRef = useRef<HTMLDivElement>(null);
	const panelRef = useRef<HTMLDivElement>(null);

	const selected = blocks.find((b) => b.id === selectedId) ?? null;
	const titles = new Map(itemPicker.map((item) => [item.id, item.title]));
	const full = blocks.length >= MAX_BLOCKS;

	const commit = useCallback(
		(next: LibraryBlock[], coalesce = false) => {
			const now = Date.now();
			if (!coalesce || now - lastCommit.current > 800) setPast((p) => [...p.slice(-49), latest.current.blocks]);
			lastCommit.current = now;
			setFuture([]);
			onChange(next);
		},
		[onChange],
	);
	const undo = () => {
		const previous = past.at(-1);
		if (!previous) return;
		lastCommit.current = 0;
		setPast((p) => p.slice(0, -1));
		setFuture((f) => [blocks, ...f]);
		onChange(previous);
	};
	const redo = () => {
		const next = future[0];
		if (!next) return;
		lastCommit.current = 0;
		setFuture((f) => f.slice(1));
		setPast((p) => [...p, blocks]);
		onChange(next);
	};

	const blockEl = (id: string) => canvasRef.current?.querySelector<HTMLElement>(`[data-block-id="${CSS.escape(id)}"]`) ?? null;
	const focusBlock = (id: string) => {
		const el = blockEl(id);
		el?.focus({ preventScroll: true });
		el?.scrollIntoView({ block: "nearest", behavior: "instant" }); // like focus(): the page's smooth scrolling would crawl across a long page
	};
	const requestPanelFocus = () => setPanelFocus((n) => n + 1);
	/** Picking a block by hand. Below xl the panel is under the whole canvas, so take the editor to it. */
	const selectBlock = (id: string) => {
		setSelectedId(id);
		setComposer(null);
		setUploadError(null);
		if (!window.matchMedia(SIDE_BY_SIDE).matches) requestPanelFocus();
	};
	useEffect(() => {
		if (!panelFocus) return;
		const panel = panelRef.current;
		panel?.querySelector<HTMLElement>("[data-panel-heading]")?.focus({ preventScroll: true });
		panel?.scrollIntoView({ block: "nearest", behavior: "instant" });
	}, [panelFocus]);

	/** Adds a block after the selected one. A block that does not validate yet never gets in. */
	const insert = (block: LibraryBlock): boolean => {
		const { blocks: current, selectedId: at } = latest.current;
		if (current.length >= MAX_BLOCKS || !libraryBlockSchema.safeParse(block).success) return false;
		const after = at ? current.findIndex((b) => b.id === at) : -1;
		const index = after < 0 ? current.length : after + 1;
		commit([...current.slice(0, index), block, ...current.slice(index)]);
		setSelectedId(block.id);
		requestAnimationFrame(() => blockEl(block.id)?.scrollIntoView({ block: "nearest", behavior: "smooth" }));
		return true;
	};
	const update = (id: string, props: object) => {
		const current = latest.current.blocks;
		if (!current.some((b) => b.id === id)) return; // deleted while an upload was in flight
		commit(current.map((b) => (b.id === id ? ({ ...b, props: { ...b.props, ...props } } as LibraryBlock) : b)), true);
	};

	async function uploadImage(file: File, scope: string): Promise<string | null> {
		const fail = (message: string) => {
			setUploadError({ scope, message });
			return null;
		};
		setUploadError(null);
		if (file.size > MAX_IMAGE_BYTES) return fail("Images can be up to 10 MB.");
		setUploading(true);
		try {
			const body = new FormData();
			body.set("purpose", "library_image");
			body.set("itemId", itemId);
			body.set("file", file);
			let response: Response;
			try {
				response = await fetch("/api/uploads", { method: "POST", credentials: "same-origin", body });
			} catch {
				return fail(NETWORK_ERROR);
			}
			const result = (await response.json().catch(() => ({}))) as { key?: string; error?: string };
			if (!response.ok || !result.key) return fail(result.error || "Could not upload the image. Try again.");
			return result.key;
		} finally {
			setUploading(false);
		}
	}
	async function addImage(file: File) {
		const key = await uploadImage(file, "composer");
		if (!key || latest.current.composer !== "image") return; // cancelled while it uploaded
		const block = newLibraryBlock("image");
		if (block.type === "image" && insert({ ...block, props: { ...block.props, key } })) {
			setComposer(null);
			requestPanelFocus();
		} else {
			setUploadError({ scope: "composer", message: "The image uploaded but could not be added to the page." });
		}
	}
	async function replaceImage(id: string, file: File) {
		const key = await uploadImage(file, id);
		if (key) update(id, { key });
	}
	const addItem = (pickedId: string) => {
		const block = newLibraryBlock("item");
		if (block.type === "item" && insert({ ...block, props: { itemId: pickedId } })) {
			setComposer(null);
			requestPanelFocus();
		}
	};
	const addLink = (url: string, title: string, description: string) => {
		const block = newLibraryBlock("link");
		if (block.type === "link" && insert({ ...block, props: { url, title, ...(description ? { description } : {}) } })) {
			setComposer(null);
			requestPanelFocus();
		}
	};

	const move = (id: string, delta: -1 | 1) => {
		const i = blocks.findIndex((b) => b.id === id);
		const j = i + delta;
		if (i < 0 || j < 0 || j >= blocks.length) return;
		const next = [...blocks];
		[next[i], next[j]] = [next[j], next[i]];
		commit(next);
		requestAnimationFrame(() => blockEl(id)?.focus());
	};
	const remove = (id: string) => {
		const i = blocks.findIndex((b) => b.id === id);
		if (i < 0) return;
		const neighbour = blocks[i + 1]?.id ?? blocks[i - 1]?.id ?? null;
		commit(blocks.filter((b) => b.id !== id));
		setSelectedId(neighbour);
		// The deleted block held focus. Hand it to the neighbour, or to the palette when the page is empty.
		requestAnimationFrame(() => {
			if (neighbour) focusBlock(neighbour);
			else paletteRef.current?.querySelector<HTMLElement>("button:not(:disabled)")?.focus();
		});
	};
	const duplicate = (id: string) => {
		const source = blocks.find((b) => b.id === id);
		if (!source || full) return;
		const copy = { ...structuredClone(source), id: `blk_${crypto.randomUUID().replaceAll("-", "").slice(0, 10)}` };
		const i = blocks.findIndex((b) => b.id === id);
		commit([...blocks.slice(0, i + 1), copy, ...blocks.slice(i + 1)]);
		setSelectedId(copy.id);
	};
	const moveTo = (id: string, index: number) => {
		const from = blocks.findIndex((b) => b.id === id);
		if (from < 0) return;
		const target = index > from ? index - 1 : index;
		if (target === from) return; // dropped where it already is
		const next = blocks.filter((b) => b.id !== id);
		next.splice(target, 0, blocks[from]);
		commit(next);
	};

	useEffect(() => {
		const onKey = (e: KeyboardEvent) => {
			if ((e.target as HTMLElement).closest("input, textarea, select, [contenteditable]")) return;
			if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === "z") {
				e.preventDefault();
				if (e.shiftKey) redo();
				else undo();
			}
		};
		window.addEventListener("keydown", onKey);
		return () => window.removeEventListener("keydown", onKey);
	});

	const palette = (
		<div ref={paletteRef} className="flex gap-1.5 overflow-x-auto pb-1 md:grid md:content-start md:overflow-visible md:pb-0">
			{PALETTE.map((entry) => {
				const Icon = entry.icon;
				const pressed = "compose" in entry && composer === entry.compose;
				return (
					<Button
						key={entry.key}
						type="button"
						variant={pressed ? "secondary" : "outline"}
						size="sm"
						disabled={full}
						aria-pressed={"compose" in entry ? pressed : undefined}
						onClick={() => {
							if ("compose" in entry) {
								const opening = composer !== entry.compose;
								setUploadError(null);
								setComposer(opening ? entry.compose : null);
								// The form lives in the side panel, which can be a long way down: take the editor to it.
								if (opening) requestPanelFocus();
							} else {
								setComposer(null);
								insert(entry.make());
							}
						}}
						className="h-auto min-h-11 shrink-0 whitespace-normal rounded-lg px-3 py-2 text-sm transition-[transform,border-color] active:scale-[0.97]"
					>
						<Icon className="size-4 text-muted-foreground" aria-hidden />
						{entry.label}
					</Button>
				);
			})}
		</div>
	);

	const toolbar = (
		<div className="flex flex-wrap items-center justify-between gap-2">
			<div className="flex items-center gap-1">
				<Button type="button" variant="ghost" size="icon" onClick={undo} disabled={past.length === 0} aria-label="Undo">
					<Undo2 className="size-4" />
				</Button>
				<Button type="button" variant="ghost" size="icon" onClick={redo} disabled={future.length === 0} aria-label="Redo">
					<Redo2 className="size-4" />
				</Button>
			</div>
			<p className="text-xs text-muted-foreground">{blocks.length} of {MAX_BLOCKS} blocks</p>
		</div>
	);

	const canvas = (
		<div className="grid min-w-0 grid-cols-1 gap-3">
			{toolbar}
			<div ref={canvasRef} className="rounded-xl border border-border bg-card p-3 sm:px-14 sm:py-6">
				{blocks.length === 0 ? <p className="py-10 text-center text-sm text-muted-foreground">Add a block from the list to start writing.</p> : null}
				{blocks.map((block, index) => {
					const isSelected = block.id === selectedId;
					return (
						<div
							key={block.id}
							data-block-id={block.id}
							tabIndex={0}
							role="group"
							aria-roledescription="block"
							aria-label={`Block ${index + 1}: ${TYPE_LABELS[block.type]}`}
							aria-current={isSelected ? "true" : undefined}
							onClick={() => selectBlock(block.id)}
							onKeyDown={(e) => {
								if (e.target !== e.currentTarget || (e.key !== "Enter" && e.key !== " ")) return;
								e.preventDefault();
								selectBlock(block.id);
							}}
							onDragOver={(e) => {
								if (!dragId) return;
								e.preventDefault();
								const rect = e.currentTarget.getBoundingClientRect();
								const at = e.clientY < rect.top + rect.height / 2 ? index : index + 1;
								setDrop((current) => (current?.index === at ? current : { index: at }));
							}}
							onDrop={(e) => {
								e.preventDefault();
								if (dragId && drop) moveTo(dragId, drop.index);
								setDragId(null);
								setDrop(null);
							}}
							className={cn(
								"group relative min-w-0 scroll-my-20 cursor-pointer rounded-md px-2 py-2 transition-[transform,box-shadow,opacity] duration-150 focus-visible:outline focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-ring",
								isSelected ? "outline outline-2 -outline-offset-2 outline-ring" : "hover:outline hover:outline-1 hover:-outline-offset-1 hover:outline-border",
								dragId === block.id && "scale-[1.02] opacity-60 shadow-lg",
							)}
						>
							{drop?.index === index ? <div className="absolute inset-x-2 -top-px z-10 h-0.5 rounded bg-primary" aria-hidden /> : null}
							{drop?.index === index + 1 && index === blocks.length - 1 ? <div className="absolute inset-x-2 -bottom-px z-10 h-0.5 rounded bg-primary" aria-hidden /> : null}
							<Button
								type="button"
								variant="ghost"
								size="icon"
								draggable
								onDragStart={(e) => {
									setDragId(block.id);
									e.dataTransfer.effectAllowed = "move";
								}}
								onDragEnd={() => {
									setDragId(null);
									setDrop(null);
								}}
								aria-label="Drag to reorder"
								className="absolute -left-10 top-2 hidden cursor-grab text-muted-foreground sm:group-hover:block"
							>
								<GripVertical className="size-4" />
							</Button>
							<div inert className="min-w-0">
								{block.type === "item" ? (
									<div className="min-w-0 rounded-xl border border-border bg-card p-4 text-sm">
										<span className="text-xs text-muted-foreground">Library item</span>
										<div className="min-w-0 [overflow-wrap:anywhere] font-medium">{titles.get(block.props.itemId) ?? "Title not available"}</div>
									</div>
								) : isBlankBlock(block) ? (
									<p className="text-sm italic text-muted-foreground">Empty {TYPE_LABELS[block.type]}</p>
								) : (
									<LibraryBlockView block={block} embeds={NO_EMBEDS} />
								)}
							</div>
							{isSelected ? (
								<div className="absolute -top-3 right-1 z-10 flex gap-0.5 rounded-lg border border-border bg-card p-0.5 shadow-md sm:-right-12 sm:top-1 sm:flex-col">
									<Button type="button" variant="ghost" size="icon" aria-label="Move up" onClick={(e) => { e.stopPropagation(); move(block.id, -1); }} className="size-8">
										<ArrowUp className="size-4" />
									</Button>
									<Button type="button" variant="ghost" size="icon" aria-label="Move down" onClick={(e) => { e.stopPropagation(); move(block.id, 1); }} className="size-8">
										<ArrowDown className="size-4" />
									</Button>
									<Button type="button" variant="ghost" size="icon" aria-label="Duplicate" disabled={full} onClick={(e) => { e.stopPropagation(); duplicate(block.id); }} className="size-8">
										<Copy className="size-4" />
									</Button>
									<Button type="button" variant="ghost" size="icon" aria-label="Delete" onClick={(e) => { e.stopPropagation(); remove(block.id); }} className="size-8">
										<Trash2 className="size-4" />
									</Button>
								</div>
							) : null}
						</div>
					);
				})}
			</div>
		</div>
	);

	const inspector = (
		// Keyed so a field's own draft state never carries over to a different block.
		<Card key={selected?.id ?? "none"} className="grid grid-cols-1 content-start gap-4 border border-border bg-card p-4 shadow-none">
			<div className="flex items-center justify-between gap-2">
				<h3 tabIndex={-1} data-panel-heading className="text-sm font-semibold outline-none">{selected ? `Edit ${TYPE_LABELS[selected.type]}` : "Edit block"}</h3>
				{selected ? (
					<Button type="button" variant="ghost" size="sm" className="xl:hidden" onClick={() => focusBlock(selected.id)}>
						Back to block
					</Button>
				) : null}
			</div>
			{!selected ? <p className="text-sm text-muted-foreground">Select a block to edit it.</p> : null}
			{selected?.type === "heading" ? (
				<>
					<InlineField label="Heading" value={selected.props.text} maxLength={200} onChange={(text) => update(selected.id, { text })} />
					<Segmented label="Heading size" value={selected.props.level} onChange={(level) => update(selected.id, { level })} options={[{ value: 2, label: "Section" }, { value: 3, label: "Subsection" }]} />
				</>
			) : null}
			{selected?.type === "text" ? (
				<InlineField
					label="Text"
					multiline
					rows={8}
					maxLength={10_000}
					value={selected.props.text}
					onChange={(text) => update(selected.id, { text })}
					hint="Select words, then use Bold, Italic or Link. A blank line starts a new paragraph."
				/>
			) : null}
			{selected?.type === "list" ? (
				<>
					<Segmented label="List style" value={selected.props.ordered} onChange={(ordered) => update(selected.id, { ordered })} options={[{ value: false, label: "Bulleted" }, { value: true, label: "Numbered" }]} />
					<InlineField
						label="Items"
						multiline
						rows={8}
						value={itemsToText(selected.props.items)}
						onChange={(text) => update(selected.id, { items: textToItems(text) })}
						hint="One item per line, up to 100."
					/>
				</>
			) : null}
			{selected?.type === "quote" ? (
				<>
					<InlineField label="Quote" multiline rows={5} maxLength={10_000} value={selected.props.text} onChange={(text) => update(selected.id, { text })} />
					<InlineField label="Source (optional)" maxLength={200} value={selected.props.cite ?? ""} onChange={(cite) => update(selected.id, { cite: cite || undefined })} />
				</>
			) : null}
			{selected?.type === "callout" ? (
				<>
					<Segmented label="Callout kind" value={selected.props.tone} onChange={(tone) => update(selected.id, { tone })} options={[{ value: "note", label: "Note" }, { value: "tip", label: "Tip" }]} />
					<InlineField label="Callout" multiline rows={5} maxLength={10_000} value={selected.props.text} onChange={(text) => update(selected.id, { text })} />
				</>
			) : null}
			{selected?.type === "code" ? (
				<>
					<PlainField label="Code" multiline mono rows={10} maxLength={20_000} value={selected.props.code} onChange={(code) => update(selected.id, { code })} />
					<PlainField label="Language label (optional)" mono maxLength={40} value={selected.props.language ?? ""} onChange={(language) => update(selected.id, { language: language || undefined })} hint="Shown above the code. There is no syntax colouring." />
				</>
			) : null}
			{selected?.type === "image" ? (
				<>
					<PlainField label="Description for screen readers" maxLength={200} value={selected.props.alt} onChange={(alt) => update(selected.id, { alt })} hint={selected.props.alt.trim() ? "Say what the image shows." : "Add alt text so screen readers can describe this image."} />
					<PlainField label="Caption (optional)" maxLength={300} value={selected.props.caption ?? ""} onChange={(caption) => update(selected.id, { caption: caption || undefined })} />
					<Field>
						<FieldLabel htmlFor={replaceUploadId}>{uploading ? "Uploading image..." : "Replace image"}</FieldLabel>
						<Input
							id={replaceUploadId}
							type="file"
							accept={IMAGE_ACCEPT}
							disabled={uploading}
							onChange={(e) => {
								const file = e.target.files?.[0];
								if (file) void replaceImage(selected.id, file);
								e.target.value = "";
							}}
						/>
						<FieldDescription className="text-xs leading-5">PNG, JPG, WebP or GIF, up to 10 MB.</FieldDescription>
					</Field>
					{uploadError?.scope === selected.id ? <p role="alert" className="text-sm text-destructive">{uploadError.message}</p> : null}
				</>
			) : null}
			{selected?.type === "divider" ? <p className="text-sm text-muted-foreground">A thin line between sections. No settings.</p> : null}
			{selected?.type === "item" ? (
				<Field>
					<FieldLabel htmlFor={itemFieldId}>Library item</FieldLabel>
					<NativeSelect id={itemFieldId} value={selected.props.itemId} onChange={(e) => update(selected.id, { itemId: e.target.value })}>
						{titles.has(selected.props.itemId) ? null : <option value={selected.props.itemId}>Current item (title not available)</option>}
						{itemPicker.map((item) => (
							<option key={item.id} value={item.id}>{item.title}</option>
						))}
					</NativeSelect>
					<FieldDescription className="text-xs leading-5">Readers see a card, or &ldquo;Not available&rdquo; if they cannot open the item.</FieldDescription>
				</Field>
			) : null}
			{selected?.type === "link" ? (
				<>
					<UrlField value={selected.props.url} onCommit={(url) => update(selected.id, { url })} />
					<PlainField label="Title" maxLength={200} value={selected.props.title} onChange={(title) => update(selected.id, { title })} />
					<PlainField label="Description (optional)" multiline maxLength={2000} value={selected.props.description ?? ""} onChange={(description) => update(selected.id, { description: description || undefined })} />
				</>
			) : null}
		</Card>
	);

	const side = composer ? (
		<ComposerPanel
			key={composer}
			kind={composer}
			itemPicker={itemPicker}
			uploading={uploading}
			uploadError={uploadError?.scope === "composer" ? uploadError.message : ""}
			onUpload={(file) => void addImage(file)}
			onPickItem={addItem}
			onAddLink={addLink}
			onCancel={() => {
				setComposer(null);
				requestPanelFocus();
			}}
		/>
	) : (
		inspector
	);

	return (
		<div className="grid grid-cols-1 gap-4 md:grid-cols-[180px_minmax(0,1fr)] xl:grid-cols-[180px_minmax(0,1fr)_300px]">
			<div className="min-w-0">{palette}</div>
			{canvas}
			{/* Under the canvas below xl (scroll-my keeps it clear of the portal's sticky header and bottom bar); sticky beside it from xl. */}
			<div
				ref={panelRef}
				className="min-w-0 scroll-my-20 md:col-span-2 xl:sticky xl:top-20 xl:col-span-1 xl:max-h-[calc(100dvh-6rem)] xl:self-start xl:overflow-y-auto"
			>
				{side}
			</div>
		</div>
	);
}
