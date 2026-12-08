import type { DefaultSession } from "next-auth";
import type { MemberStatus } from "@/db/schema";
import type { RoleKey } from "@/server/auth/permissions";

declare module "next-auth" {
	interface Session {
		user: {
			id: string;
			roles: RoleKey[];
			status: MemberStatus;
			displayName?: string;
		} & DefaultSession["user"];
	}

	interface User {
		status?: MemberStatus;
		fullName?: string | null;
		nickname?: string | null;
		/** Set by the adapter's getSessionAndUser in src/auth.ts, read by the session callback. */
		roleKeys?: string[];
	}
}
