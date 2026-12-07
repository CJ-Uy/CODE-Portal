import Link from "next/link";
import { ArrowLeft, ArrowRight } from "lucide-react";
import { Item, ItemContent, ItemDescription, ItemMedia, ItemTitle } from "@/components/codeponents/item";
import type { Guide } from "@/lib/guides/content";

/** Previous and next guide cards at the foot of a guide. */
export function GuideNeighbours({ prev, next }: { prev?: Guide; next?: Guide }) {
	if (!prev && !next) return null;
	return (
		<nav aria-label="More guides" className="grid min-w-0 gap-3 border-t border-code-line/30 pt-6 sm:grid-cols-2">
			{prev ? <Neighbour guide={prev} direction="prev" /> : null}
			{next ? <Neighbour guide={next} direction="next" /> : null}
		</nav>
	);
}

function Neighbour({ guide, direction }: { guide: Guide; direction: "prev" | "next" }) {
	const isNext = direction === "next";
	return (
		<Item asChild interactive variant="outline" className={`min-h-20 p-4 transition-colors hover:border-code-ring/60 ${isNext ? "sm:col-start-2" : ""}`}>
			<Link href={`/portal/guides/${guide.slug}`} className={`gap-3 ${isNext ? "sm:flex-row-reverse sm:text-right" : ""}`}>
				<ItemMedia className="size-9 rounded-full bg-code-accent-soft text-code-accent">
					{isNext ? <ArrowRight className="size-4" aria-hidden="true" /> : <ArrowLeft className="size-4" aria-hidden="true" />}
				</ItemMedia>
				<ItemContent>
					<ItemDescription>{isNext ? "Next guide" : "Previous guide"}</ItemDescription>
					<ItemTitle className="whitespace-normal leading-snug [overflow-wrap:anywhere]">{guide.title}</ItemTitle>
				</ItemContent>
			</Link>
		</Item>
	);
}
