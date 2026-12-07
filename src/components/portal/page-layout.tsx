import { useId, type ReactNode } from "react";
import { cn } from "@/lib/utils";

/** A consistent content frame for every signed-in portal page. */
export function PortalPage({
	children,
	className,
}: {
	children: ReactNode;
	className?: string;
}) {
	return (
		<div data-slot="portal-page" className={cn("grid min-w-0 content-start gap-6", className)}>
			{children}
		</div>
	);
}

/** Shared section heading used above Codeponents cards, lists, tables, and domain views. */
export function PortalSectionHeading({
	id,
	title,
	action,
}: {
	id?: string;
	title: ReactNode;
	action?: ReactNode;
}) {
	const generatedId = useId();
	const headingId = id ?? generatedId;

	return (
		<div className="flex min-h-10 min-w-0 flex-wrap items-center justify-between gap-2">
			<h2 id={headingId} className="font-heading font-normal text-code-section leading-snug tracking-normal text-code-ink">
				{title}
			</h2>
			{action ? <div className="flex shrink-0 items-center gap-2">{action}</div> : null}
		</div>
	);
}
