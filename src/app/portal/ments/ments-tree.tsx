"use client";

import { useEffect, useMemo, useRef, useState, type PointerEvent } from "react";
import { Check, Copy, GitBranch, LocateFixed, Maximize2, Minimize2, Minus, Plus, X } from "lucide-react";
import type { MentsPerson } from "@/db/contract/ments";
import { Button } from "@/components/codeponents/button";
import { EmptyState, EmptyStateDescription, EmptyStateIcon, EmptyStateTitle } from "@/components/codeponents/empty-state";
import { Item, ItemContent, ItemDescription, ItemTitle } from "@/components/codeponents/item";
import { ListToolbar } from "@/components/codeponents/list-toolbar";
import { layoutMentsTree, mentorLine, mentsLabel, MENTS_NODE, zoomMentsAt } from "@/lib/ments";
import { cn } from "@/lib/utils";

export function MentsTree({ people, memberId, myPersonId, initialId }: { people: MentsPerson[]; memberId: string; myPersonId?: string; initialId?: string }) {
	const me = people.find((person) => person.id === myPersonId || person.memberId === memberId);
	const startId = initialId && people.some((person) => person.id === initialId) ? initialId : me?.id;
	const [selectedId, setSelectedId] = useState(startId);
	const [query, setQuery] = useState("");
	const [zoom, setZoom] = useState<number | null>(startId ? 0.5 : null);
	const [pan, setPan] = useState<{ x: number; y: number } | null>(null);
	const [panning, setPanning] = useState(false);
	const [viewport, setViewport] = useState({ width: 800, height: 540 });
	const [copyStatus, setCopyStatus] = useState("");
	const [expanded, setExpanded] = useState(false);
	const canvasRef = useRef<HTMLDialogElement>(null);
	const fullscreenButtonRef = useRef<HTMLButtonElement>(null);
	const scrollRef = useRef<HTMLDivElement>(null);
	const drag = useRef<{ id: number; x: number; y: number; offset: { x: number; y: number }; moved: boolean } | null>(null);
	const pointers = useRef(new Map<number, { x: number; y: number }>());
	const pinch = useRef<{ distance: number; center: { x: number; y: number }; offset: { x: number; y: number }; scale: number } | null>(null);
	const suppressClick = useRef(false);
	const tree = useMemo(() => layoutMentsTree(people), [people]);
	const official = tree;
	const positions = useMemo(() => new Map(tree.nodes.map((node) => [node.person.id, node])), [tree]);
	const selected = people.find((person) => person.id === selectedId);
	const line = selected ? mentorLine(people, selected.id) : [];
	const highlighted = new Set([selectedId, ...line.map((person) => person.id)]);
	const matches = query.trim() ? people.filter((person) => `${person.name} ${person.cohort ?? ""}`.toLowerCase().includes(query.trim().toLowerCase())) : [];
	const fit = Math.min(1, (viewport.width - 24) / tree.width, (viewport.height - 24) / tree.height);
	const scale = zoom ?? fit;
	const initialNode = startId && zoom === 0.5 ? positions.get(startId) : undefined;
	const offset = pan ?? {
		x: initialNode ? viewport.width / 2 - (initialNode.x + MENTS_NODE.width / 2) * scale : (viewport.width - tree.width * scale) / 2,
		y: initialNode ? viewport.height / 2 - (initialNode.y + MENTS_NODE.height / 2) * scale : (viewport.height - tree.height * scale) / 2,
	};
	const selectedBranch = tree.branches.find((branch) => branch.nodes.some((node) => node.person.id === selectedId));

	useEffect(() => {
		if (!expanded) return;
		const previous = document.body.style.overflow;
		document.body.style.overflow = "hidden";
		return () => { document.body.style.overflow = previous; };
	}, [expanded]);

	useEffect(() => {
		const target = scrollRef.current;
		if (!target) return;
		const observer = new ResizeObserver(([entry]) => setViewport({ width: entry.contentRect.width, height: entry.contentRect.height }));
		observer.observe(target);
		return () => observer.disconnect();
	}, []);

	useEffect(() => {
		const target = scrollRef.current;
		if (!target) return;
		function wheel(event: WheelEvent) {
			event.preventDefault();
			const rect = target!.getBoundingClientRect();
			const delta = event.deltaY * (event.deltaMode === 1 ? 16 : event.deltaMode === 2 ? viewport.height : 1);
			const next = Math.max(Math.min(fit, 0.02), Math.min(1.5, scale * Math.exp(-Math.max(-300, Math.min(300, delta)) * 0.002)));
			setPan(zoomMentsAt({ x: offset.x, y: offset.y }, scale, next, { x: event.clientX - rect.left, y: event.clientY - rect.top }));
			setZoom(next);
		}
		target.addEventListener("wheel", wheel, { passive: false });
		return () => target.removeEventListener("wheel", wheel);
	}, [fit, offset.x, offset.y, scale, viewport.height]);

	function centerPerson(id: string, next = 1) {
		const node = positions.get(id);
		if (!node) return;
		setZoom(next);
		setPan({ x: viewport.width / 2 - (node.x + MENTS_NODE.width / 2) * next, y: viewport.height / 2 - (node.y + MENTS_NODE.height / 2) * next });
	}
	function zoomAtCenter(next: number) {
		setPan(zoomMentsAt(offset, scale, next, { x: viewport.width / 2, y: viewport.height / 2 }));
		setZoom(next);
	}
	function stopDrag(event: PointerEvent<HTMLDivElement>) {
		if (!pointers.current.delete(event.pointerId)) return;
		pinch.current = null;
		const remaining = [...pointers.current.entries()][0];
		drag.current = remaining ? { id: remaining[0], ...remaining[1], offset, moved: true } : null;
		setPanning(Boolean(remaining));
	}
	function toggleFullscreen() {
		const target = canvasRef.current;
		if (!target) return;
		// Close the inline dialog before moving it into the modal top layer.
		target.close();
		if (expanded) target.show(); else target.showModal();
		setExpanded(!expanded);
		fullscreenButtonRef.current?.focus();
	}

	function selectPerson(id: string, next = 1) {
		setSelectedId(id); setQuery(""); setCopyStatus(""); centerPerson(id, next);
		const url = new URL(window.location.href);
		url.searchParams.set("person", id);
		window.history.replaceState(null, "", url);
	}
	function fitAll() { setZoom(null); setPan(null); }
	function fitBranch() {
		if (!selectedBranch) return;
		const nodes = tree.nodes.filter((node) => selectedBranch.nodes.some((member) => member.person.id === node.person.id));
		const left = Math.min(...nodes.map((node) => node.x));
		const top = Math.min(...nodes.map((node) => node.y));
		const next = Math.min(1, (viewport.width - 32) / selectedBranch.width, (viewport.height - 32) / selectedBranch.height);
		setZoom(next);
		setPan({ x: (viewport.width - selectedBranch.width * next) / 2 - left * next, y: (viewport.height - selectedBranch.height * next) / 2 - top * next });
	}
	function clearPerson() {
		setSelectedId(undefined);
		const url = new URL(window.location.href);
		url.searchParams.delete("person");
		window.history.replaceState(null, "", url);
	}
	async function copyLine() {
		const url = new URL(window.location.href);
		if (selectedId) url.searchParams.set("person", selectedId);
		try { await navigator.clipboard.writeText(url.toString()); setCopyStatus("Link copied."); }
		catch { setCopyStatus("Could not copy. Copy the address from your browser."); }
	}
	if (!people.length) return <EmptyState className="gap-3"><EmptyStateIcon className="size-12 rounded-full bg-code-accent-soft text-code-accent [&_svg]:size-6"><GitBranch /></EmptyStateIcon><EmptyStateTitle>The tree is ready to grow</EmptyStateTitle><EmptyStateDescription>A member admin can add the first people and their Ments.</EmptyStateDescription></EmptyState>;

	return <div className="grid min-w-0 gap-6">
		<div className="flex flex-wrap items-center gap-2">
			<ListToolbar aria-label="Ments tree search" className="min-w-0 flex-1 sm:max-w-md" search={{ value: query, onValueChange: (value) => setQuery(value.slice(0, 100)), label: "Search the Ments tree", placeholder: "Find a name or cohort" }} />
			<Button variant="outline" onClick={() => me && selectPerson(me.id, 0.5)} disabled={!me}><LocateFixed />Find me</Button>
		</div>
		{!me ? <p className="text-sm text-muted-foreground">Your account has no matching person in the tree yet. Search for your name, or ask a member admin to link your account.</p> : null}
		{query.trim() ? <section aria-label="Search results" className="grid gap-2"><p role="status" className="text-sm text-muted-foreground">{matches.length} {matches.length === 1 ? "person" : "people"} found</p><div className="grid max-h-60 gap-1 overflow-y-auto rounded-lg border bg-card sm:grid-cols-2">{matches.map((person) => <Item key={person.id} asChild variant="muted" size="sm" interactive className="px-3 py-2"><button type="button" className="min-w-0 text-left text-sm" onClick={() => selectPerson(person.id)}><ItemContent className="grid-cols-[minmax(0,1fr)_auto] items-center"><ItemTitle>{person.name}</ItemTitle>{person.cohort ? <ItemDescription className="text-code-muted">{person.cohort}</ItemDescription> : null}</ItemContent></button></Item>)}</div></section> : null}
		<dialog open ref={canvasRef} role={expanded ? "dialog" : "group"} aria-modal={expanded || undefined} aria-label="Ments tree viewer" onCancel={(event) => { event.preventDefault(); toggleFullscreen(); }} className={cn("m-0 grid w-full min-w-0 max-w-none grid-rows-[auto_minmax(0,1fr)] overflow-hidden border border-border bg-card p-0 text-foreground", expanded ? "fixed inset-0 h-dvh max-h-none rounded-none pt-[env(safe-area-inset-top)] pb-[env(safe-area-inset-bottom)]" : "relative max-h-none rounded-xl")}>
			<div className="flex flex-wrap items-center justify-between gap-2 border-b px-3 py-2">
				<div className="flex max-w-full flex-wrap items-center gap-1"><div className="flex items-center gap-1"><Button variant="ghost" size="sm" onClick={fitAll}><GitBranch />All trees</Button>{selectedBranch ? <Button variant="ghost" size="sm" onClick={fitBranch}>This tree</Button> : null}</div><div className="ml-auto flex shrink-0 items-center gap-1"><Button variant="ghost" size="icon" aria-label="Zoom out" disabled={scale <= Math.min(fit, 0.02)} onClick={() => zoomAtCenter(Math.max(Math.min(fit, 0.02), scale / 1.5))}><Minus /></Button><span className="w-12 text-center text-xs tabular-nums" aria-label="Zoom level">{Math.round(scale * 100)}%</span><Button variant="ghost" size="icon" aria-label="Zoom in" disabled={scale >= 1.5} onClick={() => zoomAtCenter(Math.min(1.5, scale * 1.5))}><Plus /></Button><Button ref={fullscreenButtonRef} variant="ghost" size="icon" aria-label={expanded ? "Exit tree fullscreen" : "View tree fullscreen"} onClick={toggleFullscreen}>{expanded ? <Minimize2 /> : <Maximize2 />}</Button></div></div>
			</div>
			<div ref={scrollRef} role="region" aria-label="Ments tree canvas" aria-describedby="ments-canvas-help" tabIndex={0}
				className={cn("ments-scroll relative min-h-0 min-w-0 touch-none select-none overflow-hidden bg-secondary/25 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-ring", expanded ? "h-full" : "h-[24rem] sm:h-[38rem]", panning ? "cursor-grabbing" : "cursor-grab")}
				onPointerDown={(event) => {
					if (event.button !== 0 || pointers.current.size >= 2) return;
					pointers.current.set(event.pointerId, { x: event.clientX, y: event.clientY });
					if (pointers.current.size === 1) { suppressClick.current = false; drag.current = { id: event.pointerId, x: event.clientX, y: event.clientY, offset, moved: false }; return; }
					const [a, b] = [...pointers.current.values()];
					const rect = event.currentTarget.getBoundingClientRect();
					pinch.current = { distance: Math.max(1, Math.hypot(b.x - a.x, b.y - a.y)), center: { x: (a.x + b.x) / 2 - rect.left, y: (a.y + b.y) / 2 - rect.top }, offset, scale };
					drag.current = null;
					suppressClick.current = true;
					setPanning(true);
					for (const id of pointers.current.keys()) event.currentTarget.setPointerCapture(id);
				}}
				onPointerMove={(event) => {
					if (!pointers.current.has(event.pointerId)) return;
					pointers.current.set(event.pointerId, { x: event.clientX, y: event.clientY });
					if (pinch.current) {
						const [a, b] = [...pointers.current.values()];
						const start = pinch.current, rect = event.currentTarget.getBoundingClientRect();
						const next = Math.max(Math.min(fit, 0.02), Math.min(1.5, start.scale * Math.hypot(b.x - a.x, b.y - a.y) / start.distance));
						const anchored = zoomMentsAt(start.offset, start.scale, next, start.center);
						setPan({ x: anchored.x + (a.x + b.x) / 2 - rect.left - start.center.x, y: anchored.y + (a.y + b.y) / 2 - rect.top - start.center.y });
						setZoom(next);
						event.preventDefault();
						return;
					}
					const start = drag.current;
					if (!start || start.id !== event.pointerId) return;
					const dx = event.clientX - start.x, dy = event.clientY - start.y;
					if (!start.moved && Math.hypot(dx, dy) < 4) return;
					if (!start.moved) { start.moved = true; suppressClick.current = true; event.currentTarget.setPointerCapture(event.pointerId); setPanning(true); }
					event.preventDefault();
					setPan({ x: start.offset.x + dx, y: start.offset.y + dy });
				}}
				onPointerUp={stopDrag} onPointerCancel={stopDrag} onLostPointerCapture={(event) => { if (event.target === event.currentTarget) stopDrag(event); }}
				onClickCapture={(event) => { if (suppressClick.current) { event.preventDefault(); event.stopPropagation(); suppressClick.current = false; } }}
				onKeyDown={(event) => {
					if (event.target !== event.currentTarget) return;
					const directions: Record<string, [number, number]> = { ArrowLeft: [40, 0], ArrowRight: [-40, 0], ArrowUp: [0, 40], ArrowDown: [0, -40] };
					if (directions[event.key]) { event.preventDefault(); const [x, y] = directions[event.key]; setPan({ x: offset.x + x, y: offset.y + y }); }
					else if (["+", "=", "-", "0", "Home"].includes(event.key)) { event.preventDefault(); if (event.key === "0" || event.key === "Home") fitAll(); else zoomAtCenter(event.key === "-" ? Math.max(Math.min(fit, 0.02), scale / 1.5) : Math.min(1.5, scale * 1.5)); }
				}}>
					<div className="absolute left-0 top-0 origin-top-left" style={{ width: tree.width, height: tree.height, transform: `translate(${offset.x}px, ${offset.y}px) scale(${scale})` }}>
						<svg aria-hidden className="absolute inset-0" width={tree.width} height={tree.height}>
							{tree.nodes.map((node) => { const parent = positions.get(node.person.mentorId ?? ""); if (!parent) return null; const x = parent.x + MENTS_NODE.width / 2; const y = parent.y + MENTS_NODE.height; const tx = node.x + MENTS_NODE.width / 2; const middle = (y + node.y) / 2; return <path key={node.person.id} d={`M${x},${y} C${x},${middle} ${tx},${middle} ${tx},${node.y}`} fill="none" stroke={highlighted.has(node.person.id) && highlighted.has(parent.person.id) ? "#06192F" : "#90B4CC"} strokeWidth={highlighted.has(node.person.id) && highlighted.has(parent.person.id) ? 3 : 1.5} />; })}
						</svg>
						{tree.nodes.map(({ person, x, y }) => <Button key={person.id} type="button" variant="ghost" onClick={() => selectPerson(person.id)} onFocus={(event) => { if (event.currentTarget.matches(":focus-visible")) centerPerson(person.id); }} aria-pressed={selectedId === person.id} aria-label={`${person.name}${person.cohort ? `, ${person.cohort}` : ""}${person.id === me?.id ? ", you" : ""}`} className={cn("absolute flex h-auto cursor-[inherit] items-center gap-3 rounded-lg border px-3 text-left whitespace-normal", selectedId === person.id ? "border-primary bg-primary text-primary-foreground hover:bg-primary" : highlighted.has(person.id) ? "border-primary bg-secondary text-primary hover:bg-secondary" : "border-border bg-card text-foreground hover:border-primary")} style={{ left: x, top: y, width: MENTS_NODE.width, height: MENTS_NODE.height }}><span className={cn("grid size-8 shrink-0 place-items-center rounded-full text-sm font-semibold", selectedId === person.id ? "bg-white/15" : "bg-secondary text-primary")} aria-hidden>{person.name.split(/[\s,]+/).filter(Boolean).slice(0, 2).map((part) => part[0]).join("")}</span><span className="min-w-0"><span className="block break-words text-[18px] font-medium leading-5">{person.name}</span>{person.id === me?.id || person.cohort ? <span className="mt-1 block break-words text-base leading-5 opacity-80">{person.id === me?.id ? "You" : person.cohort}</span> : null}</span></Button>)}
					</div>
			</div>
		</dialog>
		<p id="ments-canvas-help" className="text-sm text-muted-foreground">Drag or swipe to pan. Pinch with two fingers or scroll over the canvas to zoom. Search or tap a name to find their place. Use All trees to see every generation. Keyboard: arrow keys to pan, + and - to zoom, 0 to reset.</p>
		{selected ? <section className="grid gap-3 border-b pb-5" aria-live="polite"><div className="flex flex-wrap items-start justify-between gap-3"><div><h2 className="font-heading font-normal text-code-group leading-7 tracking-normal text-code-ink">{selected.name}</h2><p className="text-sm text-muted-foreground">{line.length} {line.length === 1 ? "generation" : "generations"} above · {people.filter((person) => person.mentorId === selected.id).length} mentees</p></div><div className="flex gap-2"><Button variant="outline" size="sm" onClick={copyLine}>{copyStatus === "Link copied." ? <Check /> : <Copy />}Copy link</Button><Button variant="ghost" size="icon" aria-label="Clear selected person" onClick={clearPerson}><X /></Button></div></div><div className="flex flex-wrap gap-2">{line.map((person, index) => <Button key={person.id} variant="outline" size="sm" onClick={() => selectPerson(person.id)}>{mentsLabel(index + 1)}: {person.name}</Button>)}</div>{copyStatus ? <p role="status" className="text-sm">{copyStatus}</p> : null}</section> : null}
		<section className="grid gap-4" aria-label="Tree statistics"><h2 className="font-heading font-normal text-code-group leading-7 tracking-normal text-code-ink">How we’re connected</h2><dl className="grid grid-cols-2 gap-x-6 gap-y-4 sm:grid-cols-3">{[["People", people.length], ["Ments trees", official.branches.length], ["Deepest tree", `${official.generations} generations`]].map(([label, value]) => <div key={label}><dt className="text-sm text-muted-foreground">{label}</dt><dd className="mt-1 font-sans font-semibold text-code-group font-normal leading-7 tracking-normal text-code-ink tabular-nums">{value}</dd></div>)}</dl><h3 className="mt-2 font-heading font-normal text-code-compact leading-snug tracking-normal text-code-ink">Biggest Ments trees</h3><ol className="divide-y rounded-lg border bg-card">{official.branches.slice(0, 5).map((branch) => <li key={branch.root.id}><Button type="button" variant="ghost" className="h-auto w-full justify-between px-4 py-3 text-left text-sm whitespace-normal" onClick={() => selectPerson(branch.root.id)}><span className="min-w-0 break-words font-medium">{branch.root.name}</span><span className="shrink-0 text-right tabular-nums text-muted-foreground">{branch.nodes.length} people · {branch.generations} generations</span></Button></li>)}</ol></section>
	</div>;
}
