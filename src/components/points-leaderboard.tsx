import type { ReactNode } from "react";
import { ArrowUp, Crown, Sparkles, Trophy } from "lucide-react";
import { Avatar, AvatarFallback } from "@/components/codeponents/avatar";
import { Card, CardContent } from "@/components/codeponents/card";
import { EmptyState, EmptyStateDescription, EmptyStateIcon, EmptyStateTitle } from "@/components/codeponents/empty-state";
import { Item, ItemActions, ItemContent, ItemMedia, ItemTitle } from "@/components/codeponents/item";
import type { LeaderboardRow } from "@/db/repositories/retention";
import { formatPoints } from "@/lib/points";
import { competitionRanks, shownThroughRank } from "@/lib/leaderboard";
import { PointsDistribution } from "@/components/points-distribution";
import { cn } from "@/lib/utils";

function initialsFrom(name: string): string {
	const parts = name.trim().split(/\s+/).slice(0, 2);
	return parts.map((part) => part[0]?.toUpperCase() ?? "").join("") || "M";
}

function PointsAvatar({ initials, className }: { initials: string; className?: string }) {
	return (
		<Avatar className={cn("bg-code-accent-soft text-code-accent", className)}>
			<AvatarFallback delayMs={0} className="bg-transparent font-semibold text-inherit">
				{initials}
			</AvatarFallback>
		</Avatar>
	);
}

const fullNameOf = (row: LeaderboardRow) => row.fullName ?? row.name ?? "Member";
/** Members know each other by nickname; the full name sits under it, since nicknames repeat (two Marcuses, two Tims). */
const displayName = (row: LeaderboardRow) => row.nickname?.trim() || fullNameOf(row);
const subName = (row: LeaderboardRow) => (row.nickname?.trim() ? fullNameOf(row) : null);

/**
 * Easter egg, on purpose: the portal's builder sits above the board at rank 0 with
 * infinite points. Rendered here only, never stored, so it cannot leak into exports,
 * rank maths, or anyone's real position.
 */
function RankZero() {
	return (
		<div
			title="Arrays start at 0. So does this leaderboard."
			className="relative overflow-hidden rounded-xl border border-amber-400/70 bg-gradient-to-r from-amber-100 via-yellow-50 to-amber-100 p-4 text-amber-950 dark:from-amber-400/25 dark:via-yellow-300/10 dark:to-amber-400/25 dark:text-amber-50"
		>
			<Sparkles className="absolute top-2 right-3 size-4 animate-pulse text-amber-500" aria-hidden />
			<Sparkles className="absolute bottom-2 left-1/2 size-3 animate-pulse text-amber-400 [animation-delay:700ms]" aria-hidden />
			<div className="flex items-center gap-3">
				<span className="w-8 text-center font-sans text-2xl">0</span>
				<span className="relative">
					<Crown className="absolute -top-3.5 left-1/2 size-4 -translate-x-1/2 -rotate-12 text-amber-500" aria-hidden />
					<PointsAvatar initials="CU" className="size-10 bg-amber-500 text-white ring-2 ring-amber-300" />
				</span>
				<div className="min-w-0 flex-1">
					<p className="truncate font-semibold">Charles Joshua T. Uy</p>
					<p className="text-xs opacity-80">Built the Portal. Currently running for S7.5</p>
				</div>
				<span className="font-sans text-3xl leading-none" aria-label="infinite points">
					∞
				</span>
			</div>
		</div>
	);
}

function PodiumSpot({
	row,
	rank,
	place,
	isMe,
}: {
	row: LeaderboardRow;
	rank: number;
	place: 1 | 2 | 3;
	isMe: boolean;
}) {
	const name = displayName(row);
	const sub = subName(row);
	return (
		<div className={cn("flex min-w-0 flex-col items-center gap-1.5 text-center", place === 1 ? "order-2" : place === 2 ? "order-1" : "order-3")}>
			<span className="relative">
				{place === 1 ? <Crown className="absolute -top-4 left-1/2 size-5 -translate-x-1/2 text-amber-500" aria-hidden /> : null}
				<PointsAvatar
					initials={initialsFrom(fullNameOf(row))}
					className={cn(
						place === 1 ? "size-16 text-lg ring-4 ring-amber-400" : "size-12 ring-2",
						place === 2 && "ring-slate-300",
						place === 3 && "ring-orange-300",
						isMe && "ring-accent",
					)}
				/>
			</span>
			<div className="grid w-full min-w-0">
				<p className="min-w-0 truncate text-sm font-semibold" title={name}>
					{name}
					{isMe ? <span className="ml-1 text-xs text-accent">You</span> : null}
				</p>
				{sub ? (
					<p className="min-w-0 truncate text-[11px] text-muted-foreground" title={sub}>
						{sub}
					</p>
				) : null}
			</div>
			<p className="font-sans text-lg tabular-nums leading-none">{formatPoints(row.totalPoints)}</p>
			<div
				className={cn(
					"grid w-full place-items-start justify-center rounded-t-lg pt-2 font-sans text-xl",
					place === 1 ? "h-20 bg-accent text-accent-foreground" : place === 2 ? "h-14 bg-accent/60 text-accent-foreground" : "h-10 bg-accent/35",
				)}
			>
				{rank}
			</div>
		</div>
	);
}

function Stat({ label, value }: { label: string; value: string }) {
	return (
		<div className="min-w-0 bg-card px-3 py-2 text-center">
			<p className="font-sans text-xl tabular-nums">{value}</p>
			<p className="truncate text-[11px] text-muted-foreground">{label}</p>
		</div>
	);
}

export function PointsLeaderboard({ rows, meId }: { rows: LeaderboardRow[]; meId: string }) {
	if (rows.length === 0) {
		return (
			<div className="grid gap-4">
				<RankZero />
				<EmptyState className="rounded-2xl border border-dashed border-code-line/40">
					<EmptyStateIcon><Trophy aria-hidden="true" /></EmptyStateIcon>
					<EmptyStateTitle>No points yet this semester</EmptyStateTitle>
					<EmptyStateDescription>Attend events to climb the leaderboard.</EmptyStateDescription>
				</EmptyState>
			</div>
		);
	}

	const ranks = competitionRanks(rows.map((row) => row.totalPoints));
	const leader = Math.max(1, rows[0].totalPoints);
	const myIndex = rows.findIndex((row) => row.memberId === meId);
	const sortedPoints = rows.map((row) => row.totalPoints).sort((a, b) => a - b);
	const middle = Math.floor(sortedPoints.length / 2);
	const median = sortedPoints.length % 2 ? sortedPoints[middle] : (sortedPoints[middle - 1] + sortedPoints[middle]) / 2;
	const average = sortedPoints.reduce((sum, value) => sum + value, 0) / sortedPoints.length;

	let position: ReactNode;
	if (myIndex === -1) {
		position = (
			<p className="text-sm text-muted-foreground">
				You&apos;re not on the board yet. Earn points this semester to get ranked.
			</p>
		);
	} else {
		const me = rows[myIndex];
		const myRank = ranks[myIndex];
		const ahead = rows.filter((row) => row.totalPoints > me.totalPoints).at(-1);
		const behind = rows.find((row) => row.totalPoints < me.totalPoints);
		const percentile = Math.max(1, Math.round((myRank / rows.length) * 100));
		position = (
			<div className="flex flex-wrap items-center gap-x-6 gap-y-3">
				<div>
					<p className="text-xs text-muted-foreground">Your rank</p>
					<p className="font-sans text-4xl tabular-nums leading-none">
						#{myRank}
						<span className="ml-1 text-base text-muted-foreground">of {rows.length}</span>
					</p>
				</div>
				<div className="grid min-w-0 flex-1 gap-1 text-sm">
					<p>
						<span className="font-semibold tabular-nums">{formatPoints(me.totalPoints)}</span> points · Top {percentile}%
					</p>
					{ahead ? (
						<p className="flex min-w-0 items-center gap-1 text-muted-foreground">
							<ArrowUp className="size-3.5 shrink-0 text-accent" aria-hidden />
							<span className="min-w-0 truncate">
								<span className="font-semibold text-foreground">{formatPoints(ahead.totalPoints - me.totalPoints)}</span> to pass {displayName(ahead)}
							</span>
						</p>
					) : (
						<p className="text-muted-foreground">
							You&apos;re leading{behind ? ` by ${formatPoints(me.totalPoints - behind.totalPoints)}` : ""}. Keep it up.
						</p>
					)}
				</div>
			</div>
		);
	}

	// The board lists the top 10 and finishes a rank tied at 10th; "Your rank" and the stats above still count everyone.
	const shown = rows.slice(0, shownThroughRank(ranks, 10));
	const podium = shown.slice(0, 3);
	const rest = shown.slice(3);

	return (
		<div className="grid gap-4">
			<RankZero />

			<Card>
				<CardContent className="grid gap-4 p-4">
					{position}
					<div className="grid grid-cols-2 gap-px overflow-hidden rounded-lg border border-border bg-border sm:grid-cols-4">
						<Stat label="Members ranked" value={String(rows.length)} />
						<Stat label="Top score" value={formatPoints(rows[0].totalPoints)} />
						<Stat label="Median" value={formatPoints(median)} />
						<Stat label="Average" value={formatPoints(average)} />
					</div>
				</CardContent>
			</Card>

			<Card>
				<CardContent className="grid grid-cols-3 items-end gap-2 px-4 pt-8 pb-0 sm:gap-6 sm:px-10">
					{podium.map((row, index) => (
						<PodiumSpot
							key={row.memberId}
							row={row}
							rank={ranks[index]}
							place={(index + 1) as 1 | 2 | 3}
							isMe={row.memberId === meId}
						/>
					))}
				</CardContent>
			</Card>

			{rest.length > 0 ? (
				<Card>
					<CardContent className="p-0">
						<ol className="divide-y divide-border">
							{rest.map((row, offset) => {
								const index = offset + 3;
								const name = displayName(row);
								const sub = subName(row);
								const isMe = row.memberId === meId;
								return (
										<li key={row.memberId}>
									<Item className={cn("min-h-16 px-3 py-3", isMe && "bg-code-accent-soft/45")} size="sm">
										<ItemMedia className="size-7 font-sans text-lg tabular-nums text-code-muted">{ranks[index]}</ItemMedia>
										<ItemMedia variant="avatar" className="size-8 bg-transparent p-0">
											<PointsAvatar initials={initialsFrom(fullNameOf(row))} className={cn("size-8 text-xs", isMe && "ring-2 ring-code-accent")} />
										</ItemMedia>
										<ItemContent className="gap-1">
											<ItemTitle className="whitespace-normal text-sm [overflow-wrap:anywhere]">
												{name}
												{sub ? <span className="ml-2 text-xs font-normal text-code-muted">{sub}</span> : null}
												{isMe ? <span className="ml-2 text-xs text-code-accent">You</span> : null}
											</ItemTitle>
											<div className="h-1 overflow-hidden rounded-full bg-code-quiet" aria-hidden>
												<div className="block h-full rounded-full bg-code-accent/60" style={{ width: `${Math.max(2, (row.totalPoints / leader) * 100)}%` }} />
											</div>
										</ItemContent>
										<ItemActions className="font-sans text-lg tabular-nums text-code-ink">{formatPoints(row.totalPoints)}</ItemActions>
									</Item>
										</li>
								);
							})}
						</ol>
					</CardContent>
				</Card>
			) : null}

			<PointsDistribution values={rows.map((row) => row.totalPoints)} mine={myIndex === -1 ? null : rows[myIndex].totalPoints} />
		</div>
	);
}
