import type { AudienceOptions } from "@/db/repositories/email-campaigns";
import type { AudienceRule } from "@/lib/email/types";

const RELATION = { rsvp: "RSVP'd to", attended: "Attended", no_show: "RSVP'd but missed" } as const;

export function ruleLabel(rule: AudienceRule, options: AudienceOptions, memberLabels: Record<string, string>): string {
	switch (rule.kind) {
		case "roster":
			return rule.termId === "current" ? "Current member list" : "Member list";
		case "role":
			return "Role: " + (options.roles.find((r) => r.key === rule.roleKey)?.label ?? rule.roleKey);
		case "batch":
			return "Batch " + rule.batch;
		case "status":
			return "Status: " + rule.status;
		case "event":
			return RELATION[rule.relation] + " " + (options.events.find((e) => e.id === rule.eventId)?.title ?? "an event");
		case "member":
			return memberLabels[rule.memberId] ?? "A member";
		case "emails":
			return rule.emails.length === 1 ? rule.emails[0] : rule.emails.length + " pasted addresses";
		case "survey_invitees":
			return "Feedback invitees";
	}
}
