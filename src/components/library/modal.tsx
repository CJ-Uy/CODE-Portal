"use client";

import { Dialog, DialogContent } from "@/components/codeponents/dialog";

/** A Codeponents modal driven by `open`. Esc and outside interaction close it unless `locked`. */
export function Modal({
	open,
	onOpenChange,
	locked = false,
	labelledBy,
	children,
}: {
	open: boolean;
	onOpenChange: (open: boolean) => void;
	locked?: boolean;
	labelledBy: string;
	children: React.ReactNode;
}) {
	return (
		<Dialog
			open={open}
			onOpenChange={(next) => {
				if (!locked || next) onOpenChange(next);
			}}
		>
			<DialogContent
				aria-labelledby={labelledBy}
				showCloseButton={false}
				className="w-[min(92vw,30rem)] p-0"
				onEscapeKeyDown={(event) => {
					if (locked) event.preventDefault();
				}}
				onInteractOutside={(event) => {
					if (locked) event.preventDefault();
				}}
			>
				{children}
			</DialogContent>
		</Dialog>
	);
}
