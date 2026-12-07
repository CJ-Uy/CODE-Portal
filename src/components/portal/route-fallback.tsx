"use client";

import { usePathname } from "next/navigation";
import type { ReactNode } from "react";

export type RouteFallbackProps = {
	/** Exact route that should receive the route-specific loading view. */
	path: string;
	match: ReactNode;
	other: ReactNode;
};

/** Selects a route-specific loading view while keeping deep-link fallbacks neutral. */
export function RouteFallback({ path, match, other }: RouteFallbackProps) {
	return usePathname() === path ? match : other;
}
