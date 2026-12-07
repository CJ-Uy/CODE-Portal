import { PageHeader } from "./page-header";

/**
 * Compact in-context help shown at the top of an admin page or group index.
 * Keep copy to one short paragraph so it never pushes primary controls below the fold.
 */
export function AdminIntro({ title, whoFor, effect }: { title: string; whoFor: string; effect?: string }) {
	return (
		<PageHeader
			title={title}
			description={
				<>
					{whoFor}.{effect ? <span className="mt-1 block text-code-ui leading-5">{effect}.</span> : null}
				</>
			}
		/>
	);
}
