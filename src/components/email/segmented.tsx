"use client";

export function Segmented<T extends string | number>({ value, options, onChange, label }: { value: T; options: { value: T; label: React.ReactNode }[]; onChange: (v: T) => void; label: string }) {
	return (
		<div role="radiogroup" aria-label={label} className="inline-flex rounded-lg border border-border bg-background p-0.5">
			{options.map((o) => (
				<button
					key={String(o.value)}
					type="button"
					role="radio"
					aria-checked={o.value === value}
					onClick={() => onChange(o.value)}
					className="inline-flex items-center gap-1 rounded-md px-2.5 py-1 text-sm transition-colors aria-checked:bg-primary aria-checked:text-primary-foreground"
				>
					{o.label}
				</button>
			))}
		</div>
	);
}
