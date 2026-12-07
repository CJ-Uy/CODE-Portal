"use client";

import { useEffect, useState } from "react";
import { usePathname, useSearchParams } from "next/navigation";

/** Shows a thin progress line for same-origin links and GET form submissions. */
export function NavigationProgress() {
	const url = `${usePathname()}?${useSearchParams().toString()}`;
	const [startedAt, setStartedAt] = useState<string | null>(null);
	const state = startedAt === null ? "idle" : startedAt === url ? "loading" : "done";

	useEffect(() => {
		if (state === "idle") return;
		const timer = window.setTimeout(() => setStartedAt(null), state === "done" ? 300 : 15000);
		return () => window.clearTimeout(timer);
	}, [state]);

	useEffect(() => {
		function start(target: URL) {
			const current = window.location;
			if (target.origin !== current.origin) return;
			if (target.pathname === current.pathname && target.search === current.search) return;
			setStartedAt(`${current.pathname}?${new URLSearchParams(current.search).toString()}`);
		}

		function onClick(event: MouseEvent) {
			if (event.button !== 0 || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
			const anchor = (event.target as Element | null)?.closest?.("a[href]");
			if (!(anchor instanceof HTMLAnchorElement) || anchor.hasAttribute("download")) return;
			if (anchor.target && anchor.target !== "_self") return;
			start(new URL(anchor.href));
		}

		function onSubmit(event: SubmitEvent) {
			const form = event.target;
			if (!(form instanceof HTMLFormElement) || form.method !== "get") return;
			const target = new URL(form.action);
			const query = new URLSearchParams();
			for (const [key, value] of new FormData(form, event.submitter)) {
				if (typeof value === "string") query.append(key, value);
			}
			target.search = query.toString();
			start(target);
		}

		document.addEventListener("click", onClick, true);
		document.addEventListener("submit", onSubmit, true);
		return () => {
			document.removeEventListener("click", onClick, true);
			document.removeEventListener("submit", onSubmit, true);
		};
	}, []);

	if (state === "idle") return null;
	return <div aria-hidden="true" data-state={state} className="nav-progress pointer-events-none fixed inset-x-0 top-0 z-[100] h-0.5 origin-left bg-code-accent" />;
}
