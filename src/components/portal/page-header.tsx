import { cn } from "@/lib/utils";

/**
 * The top of a portal page: one clear title, a short description, and the page's actions.
 */
export function PageHeader({
	title,
	description,
	actions,
	className,
	titleId,
	titleTabIndex,
}: {
	title: string;
	description?: React.ReactNode;
	actions?: React.ReactNode;
	className?: string;
	titleId?: string;
	titleTabIndex?: number;
}) {
	return (
		<header className={cn("flex min-w-0 flex-wrap items-end justify-between gap-x-6 gap-y-4 border-b border-code-line/35 pb-5", className)}>
			<div className="min-w-0">
				<h1 id={titleId} tabIndex={titleTabIndex} className="min-w-0 [overflow-wrap:anywhere] font-serif text-code-page font-normal leading-tight tracking-normal text-code-ink">{title}</h1>
				{description ? <p className="mt-1 max-w-2xl text-code-body leading-6 text-code-muted">{description}</p> : null}
			</div>
			{actions ? <div className="flex min-w-0 flex-wrap items-center gap-2">{actions}</div> : null}
		</header>
	);
}
