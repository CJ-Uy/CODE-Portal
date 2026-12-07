export function ComposerStepLoadingFallback() {
	return (
		<div role="status" className="grid min-h-24 content-center gap-3 rounded-lg p-2">
			<span className="sr-only">Loading email step</span>
			<div aria-hidden className="h-4 w-2/5 animate-pulse rounded bg-muted" />
			<div aria-hidden className="h-9 w-full animate-pulse rounded-md bg-muted/70" />
		</div>
	);
}

export function EditorLoadingFallback({ layout = "wide" }: { layout?: "wide" | "compact" }) {
	return (
		<div
			role="status"
			className={"grid content-start gap-3 rounded-xl border border-border bg-card p-4 " + (layout === "compact" ? "min-h-[30rem]" : "min-h-[38rem]")}
		>
			<span className="sr-only">Loading email editor</span>
			<div aria-hidden className="h-8 w-2/5 animate-pulse rounded-md bg-muted" />
			<div aria-hidden className="h-4 w-3/5 animate-pulse rounded bg-muted/70" />
			<div aria-hidden className="mt-2 min-h-64 animate-pulse rounded-lg bg-muted/40" />
		</div>
	);
}
