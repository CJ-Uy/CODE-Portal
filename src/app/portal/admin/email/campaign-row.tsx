import Link from "next/link";
import { Item, ItemActions, ItemContent, ItemDescription, ItemTitle } from "@/components/codeponents/item";
import type { CampaignListItem } from "@/db/repositories/email-campaigns";
import { EmailStatus } from "./email-status";

const MANILA = new Intl.DateTimeFormat("en", { timeZone: "Asia/Manila", month: "short", day: "numeric", hour: "numeric", minute: "2-digit" });
export const formatManila = (date: Date) => MANILA.format(date);

export function CampaignRow({ campaign, meta, index = 0 }: { campaign: CampaignListItem; meta: string; index?: number }) {
	const href = campaign.status === "draft" ? `/portal/admin/email/sends/${campaign.id}/edit` : `/portal/admin/email/sends/${campaign.id}`;
	return (
		<li className="row-enter" style={{ animationDelay: `${Math.min(index, 8) * 30}ms` }}>
			<Item asChild variant="default" className="rounded-lg">
				<Link href={href}>
					<ItemContent><ItemTitle>{campaign.subject.trim() || "Untitled email"}</ItemTitle><ItemDescription className="truncate text-sm">{meta}</ItemDescription></ItemContent>
					<ItemActions><EmailStatus status={campaign.status} /></ItemActions>
				</Link>
			</Item>
		</li>
	);
}
