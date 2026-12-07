"use client";

import Form from "next/form";
import { Search } from "lucide-react";
import { useState } from "react";
import { Button } from "@/components/codeponents/button";
import { ListToolbar } from "@/components/codeponents/list-toolbar";

export function MemberSearchToolbar({ query }: { query: string }) {
	const [value, setValue] = useState(query);

	return (
		<Form action="" className="w-full sm:w-80">
			<input type="hidden" name="q" value={value} />
			<ListToolbar
				aria-label="Search member directory"
				className="sm:flex sm:flex-row sm:items-center"
				search={{
					value,
					onValueChange: (next) => setValue(next.slice(0, 100)),
					label: "Search members",
					placeholder: "Search name, email, or status",
				}}
				actions={
					<Button type="submit" size="sm">
						<Search className="size-4" /> Search
					</Button>
				}
			/>
		</Form>
	);
}
