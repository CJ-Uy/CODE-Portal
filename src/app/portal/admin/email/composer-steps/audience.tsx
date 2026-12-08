"use client";

import { AudiencePicker } from "@/components/email/audience-picker";
import type { AudienceOptions, AudiencePreview } from "@/db/repositories/email-campaigns";
import type { Audience } from "@/lib/email/types";

export function AudienceStep({
	audience,
	onChange,
	options,
	memberLabels,
	onLabel,
	categoryId,
	categoryName,
	onPreview,
}: {
	audience: Audience;
	onChange: (audience: Audience) => void;
	options: AudienceOptions;
	memberLabels: Record<string, string>;
	onLabel: (memberId: string, name: string) => void;
	categoryId: string | null;
	categoryName: string | null;
	onPreview: (preview: AudiencePreview | null) => void;
}) {
	return (
		<AudiencePicker
			value={audience}
			onChange={onChange}
			options={options}
			memberLabels={memberLabels}
			onLabel={onLabel}
			categoryId={categoryId}
			categoryName={categoryName}
			onPreview={onPreview}
		/>
	);
}
