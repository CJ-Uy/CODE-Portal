"use client";

import { useState } from "react";
import { KeyRound, LoaderCircle } from "lucide-react";
import { Button } from "@/components/ui/button";

export function LocalDemoSignInButton({ redirectTo }: { redirectTo: string }) {
	const [pending, setPending] = useState(false);
	const [error, setError] = useState<string | null>(null);

	async function signInLocally() {
		setPending(true);
		setError(null);

		try {
			const response = await fetch("/api/auth/e2e", {
				method: "POST",
				cache: "no-store",
				headers: { "content-type": "application/json" },
				body: JSON.stringify({ email: "admin@example.com" }),
			});

			if (!response.ok) {
				setError("Local sign-in could not start. Check that the local database is ready.");
				return;
			}

			window.location.assign(redirectTo);
		} catch {
			setError("Local sign-in could not reach the development server.");
		} finally {
			setPending(false);
		}
	}

	return (
		<div className="mt-5 border-t border-white/10 pt-5">
			<Button
				variant="outline"
				className="w-full border-white/25 bg-transparent text-white hover:bg-white/10 hover:text-white"
				type="button"
				disabled={pending}
				onClick={signInLocally}
			>
				{pending ? <LoaderCircle className="animate-spin" /> : <KeyRound />}
				Use local demo account
			</Button>
			<p className="mt-2 text-center text-xs leading-5 text-white/55">Development only. Opens the portal as the seeded demo admin.</p>
			{error ? <p className="mt-2 text-sm text-red-200" role="alert">{error}</p> : null}
		</div>
	);
}
