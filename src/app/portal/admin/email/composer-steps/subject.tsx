"use client";

import { TaggedField } from "@/components/email/tagged-field";

export function SubjectStep({ subject, preheader, onSubjectChange, onPreheaderChange }: {
	subject: string;
	preheader: string;
	onSubjectChange: (value: string) => void;
	onPreheaderChange: (value: string) => void;
}) {
	return (
		<div className="grid gap-4">
			<TaggedField label="Subject" value={subject} onChange={onSubjectChange} maxLength={200} placeholder="This week at CODE" />
			<TaggedField label="Preview text" value={preheader} onChange={onPreheaderChange} maxLength={200} hint="Shown after the subject in most inboxes." />
		</div>
	);
}
