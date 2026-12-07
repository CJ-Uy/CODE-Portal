"use client";

import { Personalization } from "../personalization";
import type { Audience, EmailBlock } from "@/lib/email/types";
import type { MergeOverrides, MergeSheet } from "@/lib/email/merge";
import type { PersonalizationPreview } from "@/db/repositories/email-campaigns";
import type { FooterInput } from "@/lib/email/render";

export function PersonalizationStep({
	audience,
	categoryId,
	tags,
	overrides,
	onChange,
	sheet,
	onSheetChange,
	onPreview,
	subject,
	preheader,
	blocks,
	baseUrl,
	footer,
}: {
	audience: Audience;
	categoryId: string | null;
	tags: string[];
	overrides: MergeOverrides;
	onChange: (overrides: MergeOverrides) => void;
	sheet: MergeSheet | null;
	onSheetChange: (sheet: MergeSheet | null) => void;
	onPreview: (preview: PersonalizationPreview) => void;
	subject: string;
	preheader: string;
	blocks: EmailBlock[];
	baseUrl: string;
	footer: FooterInput;
}) {
	return (
		<Personalization
			audience={audience}
			categoryId={categoryId}
			tags={tags}
			overrides={overrides}
			onChange={onChange}
			sheet={sheet}
			onSheetChange={onSheetChange}
			onPreview={onPreview}
			subject={subject}
			preheader={preheader}
			blocks={blocks}
			baseUrl={baseUrl}
			footer={footer}
		/>
	);
}
