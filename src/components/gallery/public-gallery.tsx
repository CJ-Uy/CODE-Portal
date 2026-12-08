"use client";

import { useMemo, useState } from "react";
import dynamic from "next/dynamic";
import type { ComponentType } from "react";
import type { GalleryPublicItem } from "@/db/repositories/gallery";
import { countLabel, groupByDay } from "@/lib/gallery/view";
import { GalleryTimeline } from "./gallery-timeline";

type PublicLightboxProps = { items: GalleryPublicItem[]; openId: string | null; onOpenChange(id: string | null): void };

const Lightbox = dynamic<PublicLightboxProps>(
	() => import("./lightbox").then((module) => module.Lightbox as ComponentType<PublicLightboxProps>),
	{
		ssr: false,
		loading: () => <div role="status" className="fixed inset-0 z-50 grid place-items-center bg-[#06192f] text-sm text-white">Opening photo...</div>,
	},
);

/** The public roll: the same timeline and viewer as the portal, read-only, with nothing about who uploaded. */
export function PublicGallery({ items }: { items: GalleryPublicItem[] }) {
	const [openId, setOpenId] = useState<string | null>(null);
	const groups = useMemo(() => groupByDay(items).map((group) => ({ ...group, detail: countLabel(group.items) })), [items]);
	return (
		<>
			<GalleryTimeline groups={groups} onTile={(item) => setOpenId(item.id)} />
			{openId ? <Lightbox items={items} openId={openId} onOpenChange={setOpenId} /> : null}
		</>
	);
}
