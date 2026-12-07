"use client";

import { useEffect, useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import { Search } from "lucide-react";
import { Button } from "@/components/codeponents/button";
import {
	CommandDialog,
	CommandInput,
	CommandList,
	CommandEmpty,
	CommandGroup,
	CommandItem,
} from "@/components/codeponents/command";

export type PortalCommandItem = {
	label: string;
	href: string;
	group: string;
};

export function PortalCommandMenu({
	items,
}: {
	items: PortalCommandItem[];
}) {
	const [open, setOpen] = useState(false);
	const router = useRouter();
	const groups = useMemo(() => {
		const result = new Map<string, PortalCommandItem[]>();
		for (const item of items) result.set(item.group, [...(result.get(item.group) ?? []), item]);
		return [...result.entries()];
	}, [items]);

	useEffect(() => {
		function onKeyDown(event: KeyboardEvent) {
			if ((event.metaKey || event.ctrlKey) && event.key.toLocaleLowerCase() === "k") {
				event.preventDefault();
				setOpen(true);
			}
		}
		document.addEventListener("keydown", onKeyDown);
		return () => document.removeEventListener("keydown", onKeyDown);
	}, []);

	return (
		<>
			<Button
				type="button"
				variant="ghost"
				size="sm"
				aria-label="Search portal"
				title="Search portal"
				onClick={() => setOpen(true)}
				className="size-10 gap-2 border-transparent bg-transparent px-2 text-primary-foreground hover:bg-white/10 hover:text-primary-foreground lg:w-auto lg:border lg:border-border lg:bg-background lg:px-3 lg:text-muted-foreground lg:hover:bg-muted lg:hover:text-foreground"
			>
				<Search aria-hidden="true" />
				<span className="hidden lg:inline">Search portal</span>
				<kbd className="hidden rounded border border-border/70 px-1.5 py-0.5 text-[10px] font-medium lg:inline">⌘ K</kbd>
			</Button>
			<CommandDialog open={open} onOpenChange={setOpen} title="Search portal" description="Find a portal page and open it without leaving your workspace.">
				<CommandInput placeholder="Search pages" />
				<CommandList>
					<CommandEmpty>No portal pages match.</CommandEmpty>
					{groups.map(([group, groupItems]) => (
						<CommandGroup key={group} heading={group}>
							{groupItems.map((item) => (
								<CommandItem
									key={item.href}
									value={`${item.label} ${group} ${item.href}`}
									onSelect={() => {
										setOpen(false);
										router.push(item.href);
									}}
								>
									{item.label}
								</CommandItem>
							))}
						</CommandGroup>
					))}
				</CommandList>
			</CommandDialog>
		</>
	);
}
