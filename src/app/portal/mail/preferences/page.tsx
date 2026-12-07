import Link from "next/link";
import { ArrowLeft } from "lucide-react";
import { getRepositories } from "@/db";
import { Button } from "@/components/codeponents/button";
import { requireActor } from "@/server/auth/actor";
import { PreferencesList } from "./preferences-list";

export const dynamic = "force-dynamic";

export default async function PreferencesPage() {
	const actor = await requireActor();
	const { email } = await getRepositories();
	const rows = await email.member.listPreferences(actor);
	return (
		<div className="grid w-full min-w-0 max-w-2xl gap-5">
			<Button asChild variant="ghost" size="sm" className="min-h-11 w-fit justify-self-start">
				<Link href="/portal/mail"><ArrowLeft aria-hidden="true" />Mail</Link>
			</Button>
			<header className="grid gap-1.5 border-b border-code-line/35 pb-5">
				<p className="text-sm font-medium text-code-accent">Make it yours</p>
				<h1 className="font-serif text-code-page font-normal leading-tight tracking-normal text-code-ink">Email preferences</h1>
				<p className="max-w-xl text-sm leading-6 text-code-muted">Choose which CODE emails reach your inbox. Changes save as you go.</p>
			</header>
			<PreferencesList rows={rows} />
		</div>
	);
}
