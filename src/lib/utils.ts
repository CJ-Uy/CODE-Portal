import { type ClassValue, clsx } from "clsx";
import { extendTailwindMerge } from "tailwind-merge";

const mergeClasses = extendTailwindMerge({
	extend: {
		classGroups: {
			"font-size": [
				{
					text: [
						"code-display",
						"code-page",
						"code-section",
						"code-group",
						"code-compact",
						"code-body",
						"code-ui",
						"code-meta",
					],
				},
			],
		},
	},
});

export function cn(...inputs: ClassValue[]) {
	return mergeClasses(clsx(inputs));
}
