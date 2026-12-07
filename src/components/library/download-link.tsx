"use client";

import { Download } from "lucide-react";
import { Button } from "@/components/codeponents/button";
import { sendActivity } from "./activity-ping";

/** A file download. The route serves it as an attachment; the click also counts one download. */
export function DownloadLink({ itemId, href, className, children }: { itemId: string; href: string; className?: string; children?: React.ReactNode }) {
	return (
		<Button asChild variant="outline" className={className}>
			<a href={href} download onClick={() => sendActivity(itemId, { kind: "download" })}>
				<Download aria-hidden />
				{children ?? "Download"}
			</a>
		</Button>
	);
}
