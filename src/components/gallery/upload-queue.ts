"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { useRouter } from "next/navigation";

type Upload = { id: number; file: File; folderId: string | null; status: "waiting" | "uploading" | "done" | "failed"; progress: number; error?: string };

const CONCURRENT = 3;

/** Uploads picked files in small concurrent batches and refreshes once after each burst. */
export function useUploadQueue() {
	const router = useRouter();
	const [uploads, setUploads] = useState<Upload[]>([]);
	const nextId = useRef(1);
	const running = useRef(new Set<number>());
	const refreshTimer = useRef<ReturnType<typeof setTimeout> | null>(null);

	const patch = useCallback((id: number, change: Partial<Upload>) => setUploads((list) => list.map((upload) => (upload.id === id ? { ...upload, ...change } : upload))), []);

	const add = useCallback((files: File[], folderId: string | null) => {
		setUploads((list) => [...list, ...files.map((file) => ({ id: nextId.current++, file, folderId, status: "waiting" as const, progress: 0 }))]);
	}, []);

	const retry = useCallback((id: number) => patch(id, { status: "waiting", progress: 0, error: undefined }), [patch]);
	const clearFinished = useCallback(() => setUploads((list) => list.filter((upload) => upload.status !== "done" && upload.status !== "failed")), []);

	useEffect(() => {
		const free = CONCURRENT - running.current.size;
		for (const upload of uploads.filter((candidate) => candidate.status === "waiting" && !running.current.has(candidate.id)).slice(0, Math.max(0, free))) {
			running.current.add(upload.id);
			patch(upload.id, { status: "uploading" });
			void import("./uploader")
				.then(({ uploadGalleryFile }) => uploadGalleryFile(upload.file, { folderId: upload.folderId, onProgress: (progress) => patch(upload.id, { progress }) }))
				.then(() => {
					patch(upload.id, { status: "done", progress: 1 });
					if (refreshTimer.current) clearTimeout(refreshTimer.current);
					refreshTimer.current = setTimeout(() => router.refresh(), 600);
				})
				.catch((error: unknown) => patch(upload.id, { status: "failed", error: error instanceof Error ? error.message : "Upload failed." }))
				.finally(() => running.current.delete(upload.id));
		}
	}, [uploads, patch, router]);

	const active = uploads.some((upload) => upload.status === "waiting" || upload.status === "uploading");
	useEffect(() => {
		if (!active) return;
		const warn = (event: BeforeUnloadEvent) => event.preventDefault();
		window.addEventListener("beforeunload", warn);
		return () => window.removeEventListener("beforeunload", warn);
	}, [active]);

	return { uploads, add, retry, clearFinished, active };
}
