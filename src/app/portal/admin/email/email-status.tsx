import { Badge, type BadgeProps } from "@/components/codeponents/badge";
import type { EmailCampaignStatus, EmailDeliveryStatus } from "@/lib/email/types";

type EmailStatusValue = EmailCampaignStatus | EmailDeliveryStatus;

const LABELS: Record<EmailStatusValue, string> = {
	draft: "Draft",
	scheduled: "Scheduled",
	sending: "Sending",
	sent: "Sent",
	cancelled: "Cancelled",
	failed: "Failed",
	pending: "Queued",
	skipped_optout: "Opted out",
};

const TONES: Record<EmailStatusValue, NonNullable<BadgeProps["tone"]>> = {
	draft: "neutral",
	scheduled: "info",
	sending: "info",
	sent: "positive",
	cancelled: "neutral",
	failed: "danger",
	pending: "info",
	skipped_optout: "neutral",
};

export function EmailStatus({ status }: { status: EmailStatusValue }) {
	return <Badge tone={TONES[status]} appearance="minimal" dot>{LABELS[status]}</Badge>;
}
