import Link from "next/link";
import { notFound } from "next/navigation";
import { ArrowLeft, Settings2 } from "lucide-react";
import { getRepositories } from "@/db";
import { EmailPreview } from "@/components/email/email-preview";
import { Badge } from "@/components/codeponents/badge";
import { Button } from "@/components/codeponents/button";
import { Card, CardContent, CardFooter, CardHeader } from "@/components/codeponents/card";
import { requireActor } from "@/server/auth/actor";
import { emailConfigFromEnv } from "@/server/email/db";

export const dynamic = "force-dynamic";
const DATE = new Intl.DateTimeFormat("en", { timeZone: "Asia/Manila", dateStyle: "medium", timeStyle: "short" });

export default async function MailReaderPage({ params }: { params: Promise<{ id: string }> }) {
	const actor = await requireActor();
	const { id } = await params;
	const { email } = await getRepositories();
	const view = await email.member.getForReader(actor, id, emailConfigFromEnv().publicBaseUrl);
	if (!view) notFound();
	return (
		<article className="mx-auto grid w-full min-w-0 max-w-[760px] gap-4">
			<Button asChild variant="ghost" size="sm" className="min-h-11 w-fit justify-self-start">
				<Link href="/portal/mail">
					<ArrowLeft aria-hidden="true" />
					All mail
				</Link>
			</Button>
			<Card className="min-w-0 overflow-hidden border border-code-line/25">
				<CardHeader className="gap-3 pb-4">
					<div className="flex min-w-0 flex-wrap items-center gap-2">
						<Badge tone="neutral" appearance="minimal">{view.categoryName}</Badge>
						<time dateTime={view.sentAt?.toISOString()} className="text-xs text-code-muted">{view.sentAt ? DATE.format(view.sentAt) : ""}</time>
					</div>
					<h1 className="min-w-0 break-words font-serif text-code-page font-normal leading-tight tracking-normal text-code-ink text-balance">{view.subject}</h1>
					<p className="text-sm text-code-muted">From {view.senderName ?? "CODE"}</p>
				</CardHeader>
				<CardContent className="border-t border-code-line/25 p-0">
					<EmailPreview email={view} />
				</CardContent>
				<CardFooter className="flex-wrap justify-between border-t border-code-line/25 pt-4">
					<p className="text-sm text-code-muted">Sent to you because: {view.categoryName}.</p>
					<Button asChild variant="outline" size="sm" className="min-h-11">
						<Link href="/portal/mail/preferences"><Settings2 aria-hidden="true" />Email preferences</Link>
					</Button>
				</CardFooter>
			</Card>
		</article>
	);
}
