"use client";

import { useEffect, useRef, useState } from "react";
import { ArrowUpRight, Check, Copy, X } from "lucide-react";
import { LinkKindTile } from "@/components/portal/link-kind-tile";
import { Badge } from "@/components/codeponents/badge";
import { Button } from "@/components/codeponents/button";
import { Item, ItemActions, ItemContent, ItemDescription, ItemMedia, ItemTitle } from "@/components/codeponents/item";
import { ListToolbar } from "@/components/codeponents/list-toolbar";
import { LINK_KIND_LABELS } from "@/lib/link-kinds";
import { countLinks, filterSections, type DirectoryLink, type DirectorySection } from "./directory";

// Below this many links the whole list fits on a screen or two, and a search box is only clutter.
const SEARCH_FROM = 6;

export function DirectoryView({ sections }: { sections: DirectorySection[] }) {
	const [query, setQuery] = useState("");
	const [copied, setCopied] = useState<{ id: string; ok: boolean } | null>(null);
	const toolbarRef = useRef<HTMLDivElement>(null);
	const total = countLinks(sections);
	const visible = filterSections(sections, query);
	const found = countLinks(visible);

	useEffect(() => {
		if (!copied) return;
		// The failure message tells people what to do instead, so it stays long enough to read.
		const timer = window.setTimeout(() => setCopied(null), copied.ok ? 2000 : 6000);
		return () => window.clearTimeout(timer);
	}, [copied]);

	// Both clear buttons hand focus back to the field, since the empty-state one disappears once the list returns.
	function clearSearch() {
		setQuery("");
		toolbarRef.current?.querySelector<HTMLInputElement>("[role='searchbox']")?.focus();
	}

	async function copy(link: DirectoryLink) {
		let ok = false;
		try {
			await navigator.clipboard.writeText(link.url);
			ok = true;
		} catch {
			// In-app browsers (Messenger, Instagram) often block the Clipboard API but still allow the older copy command.
			const field = document.createElement("textarea");
			field.value = link.url;
			field.setAttribute("readonly", "");
			field.style.position = "fixed";
			field.style.opacity = "0";
			document.body.appendChild(field);
			field.select();
			ok = document.execCommand("copy");
			field.remove();
		}
		setCopied({ id: link.id, ok });
	}

	return (
		<div className="grid min-w-0 gap-6">
			{total >= SEARCH_FROM ? (
				<div ref={toolbarRef}>
					<ListToolbar
						aria-label="Important links"
						search={{ value: query, onValueChange: setQuery, label: "Search important links", placeholder: "Search by name, type or site" }}
						activeFilters={<span role="status">{query.trim() ? `${found} of ${total} links` : `${total} links`}</span>}
						onClearFilters={query ? clearSearch : undefined}
					/>
				</div>
			) : null}

			{visible.length === 0 ? (
				<div className="grid justify-items-start gap-2 rounded-xl border border-dashed border-border px-5 py-8">
					<h2 className="font-heading font-normal text-code-group leading-7 tracking-normal text-code-ink text-balance [overflow-wrap:anywhere]">Nothing matches &quot;{query.trim()}&quot;</h2>
					<p className="text-sm text-muted-foreground">Try a shorter word, a type such as form, or the site name.</p>
					<Button type="button" variant="outline" className="mt-2" onClick={clearSearch}>
						<X aria-hidden />
						Clear search
					</Button>
				</div>
			) : (
				<div className="grid items-start gap-x-8 gap-y-10 lg:grid-cols-2">
					{visible.map((section) => (
						<section key={section.id} aria-labelledby={`links-${section.id}`} className="grid min-w-0 gap-3">
							<h2 id={`links-${section.id}`} className="font-heading font-normal text-code-group leading-7 tracking-normal text-code-ink text-balance [overflow-wrap:anywhere]">
								{section.name}
							</h2>
							<ul className="divide-y divide-border/50 overflow-hidden rounded-xl border border-border/60 bg-card">
								{section.links.map((link) => (
									<li key={link.id} className="flex min-w-0 items-stretch transition-colors has-[a:hover]:bg-secondary/35 has-[a:focus-visible]:bg-secondary/35">
										<Item asChild variant="default" size="default" interactive className="flex-1 gap-3 px-4 py-3.5">
											<a href={link.url} target="_blank" rel="noreferrer" className="group flex min-w-0 items-start gap-3 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-ring">
												<ItemMedia className="mt-0.5"><LinkKindTile kind={link.kind} /></ItemMedia>
												<ItemContent className="gap-0.5">
													<ItemTitle className="w-full whitespace-normal [overflow-wrap:anywhere] group-hover:text-accent">
														{link.title}
												{link.isNew ? <Badge tone="info" appearance="minimal" className="ml-2 align-middle">New</Badge> : null}
													</ItemTitle>
													{link.description ? <ItemDescription className="text-sm leading-5 [overflow-wrap:anywhere]">{link.description}</ItemDescription> : null}
													<ItemDescription className="mt-0.5 text-xs leading-5">{LINK_KIND_LABELS[link.kind]} <span aria-hidden>·</span> <span className="[overflow-wrap:anywhere]">{link.host}</span></ItemDescription>
												</ItemContent>
												<ItemActions className="mt-0.5 text-code-muted group-hover:text-code-accent"><ArrowUpRight aria-hidden /></ItemActions>
												<span className="sr-only">(opens in a new tab)</span>
											</a>
										</Item>
										<Button
											type="button"
											variant="ghost"
											size="icon"
											className="mr-2 mt-2.5 size-9 shrink-0 text-muted-foreground hover:bg-secondary hover:text-accent"
											aria-label={`Copy link to ${link.title}`}
											title="Copy link"
											onClick={() => void copy(link)}
										>
											{copied?.id === link.id && copied.ok ? <Check aria-hidden /> : <Copy aria-hidden />}
										</Button>
									</li>
								))}
							</ul>
						</section>
					))}
				</div>
			)}
			<div aria-live="polite" className="pointer-events-none fixed inset-x-4 bottom-24 z-50 flex justify-center lg:bottom-8">
				{copied ? (
					<p className="max-w-full rounded-md border border-code-line/35 bg-card px-4 py-3 text-center text-sm font-medium text-code-ink shadow-lg">
						{copied.ok ? "Link copied" : "Could not copy. Open the link and copy it from the address bar."}
					</p>
				) : null}
			</div>
		</div>
	);
}
