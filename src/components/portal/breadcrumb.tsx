"use client";

import { useRouter } from "next/navigation";
import type { MouseEvent, ReactNode } from "react";
import { ChevronRight } from "lucide-react";
import {
	Breadcrumb as CodeBreadcrumb,
	BreadcrumbItem,
	BreadcrumbLink as CodeBreadcrumbLink,
	BreadcrumbList,
	BreadcrumbPage,
	BreadcrumbSeparator,
} from "@/components/codeponents/breadcrumb";

export function Breadcrumb({ items }: { items: { label: string; href?: string }[] }) {
	return (
		<CodeBreadcrumb>
			<BreadcrumbList className="gap-x-1.5 gap-y-1">
				{items.map((item, index) => (
					<FragmentItem key={`${item.label}-${index}`} item={item} showSeparator={index > 0} />
				))}
			</BreadcrumbList>
		</CodeBreadcrumb>
	);
}

function FragmentItem({ item, showSeparator }: {
	item: { label: string; href?: string };
	showSeparator: boolean;
}) {
	return (
		<>
			{showSeparator ? <BreadcrumbSeparator><ChevronRight className="size-3.5 opacity-60" /></BreadcrumbSeparator> : null}
			<BreadcrumbItem>
				{item.href ? <PortalBreadcrumbLink href={item.href}>{item.label}</PortalBreadcrumbLink> : <BreadcrumbPage>{item.label}</BreadcrumbPage>}
			</BreadcrumbItem>
		</>
	);
}

function PortalBreadcrumbLink({ href, children }: { href: string; children: ReactNode }) {
	const router = useRouter();
	const navigate = (event: MouseEvent<HTMLAnchorElement>) => {
		if (event.defaultPrevented || event.button !== 0 || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
		event.preventDefault();
		router.push(href);
	};
	return (
		<CodeBreadcrumbLink
			href={href}
			onClick={navigate}
		>
			{children}
		</CodeBreadcrumbLink>
	);
}
