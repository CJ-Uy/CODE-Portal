import { redirect } from "next/navigation"
import { signInPath } from "@/server/auth/sign-in"
import { Award, ChevronDown, QrCode, ShieldCheck, Sparkles } from "lucide-react"
import { getRepositories } from "@/db"
import { Avatar, AvatarFallback } from "@/components/codeponents/avatar"
import { buttonVariants } from "@/components/codeponents/button"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/codeponents/card"
import {
  EmptyState,
  EmptyStateDescription,
  EmptyStateIcon,
  EmptyStateTitle,
} from "@/components/codeponents/empty-state"
import { Item, ItemActions, ItemContent, ItemDescription, ItemGroup, ItemTitle } from "@/components/codeponents/item"
import { MetricCard } from "@/components/codeponents/metric-card"
import { MemberCodeCard } from "@/components/member-code-card"
import { STATUS_LABEL } from "@/components/retention-parts"
import { getActor } from "@/server/auth/actor"
import { EditProfileForm } from "./edit-profile-form"
import { buildPointBreakdown } from "./point-breakdown"

export const dynamic = "force-dynamic"

function initialsFrom(name: string): string {
  const parts = name.trim().split(/\s+/).slice(0, 2)
  return parts.map((part) => part[0]?.toUpperCase() ?? "").join("") || "M"
}

export default async function ProfilePage({
  searchParams,
}: {
  searchParams: Promise<{ code?: string }>
}) {
  const actor = await getActor()
  if (!actor) redirect(await signInPath())

  const repositories = await getRepositories()
  const member = await repositories.members.getById(actor, actor.memberId)
  if (!member) redirect(await signInPath())
  const [loadedHistory, pointTypes] = await Promise.all([
    repositories.retention.myHistory(actor, {}).catch(() => null),
    repositories.pointTypes.list().catch(() => null),
  ])
  const history = loadedHistory ?? { summary: null, records: [], progress: null }
  const pointRows = loadedHistory && pointTypes ? buildPointBreakdown(pointTypes, loadedHistory.records) : null
  const totalPoints = pointRows?.reduce((total, row) => total + row.totalPoints, 0) ?? null

  const displayName = member.nickname ?? member.fullName ?? member.name ?? member.email
  const formalName = member.fullName ?? member.name ?? displayName
  const subtitle = [member.batch ? `Batch ${member.batch}` : null, member.pronouns].filter(Boolean).join(" · ")
  // Home's "Show my check-in code" link lands here with ?code=1, so the code is already open.
  const openCode = Boolean((await searchParams).code)
  const progress = history.progress && history.progress.required > 0 ? history.progress : null

  return (
    <div className="grid min-w-0 gap-6 xl:grid-cols-[minmax(0,1.15fr)_minmax(20rem,0.85fr)]">
      <div className="grid min-w-0 content-start gap-6">
        <Card className="relative isolate min-w-0 overflow-hidden border border-code-line/30 bg-code-hero shadow-[0_16px_40px_-30px_color-mix(in_srgb,var(--code-hero)_38%,transparent)]">
          <CardContent className="p-5 sm:p-7">
            <div className="flex min-w-0 flex-wrap items-end gap-4">
              <Avatar className="size-20 border-4 border-code-surface text-2xl shadow-sm">
                <AvatarFallback delayMs={0} className="text-2xl font-semibold">
                  {initialsFrom(displayName)}
                </AvatarFallback>
              </Avatar>
              <div className="grid min-w-0 flex-1 gap-1 pb-1">
                <div className="flex min-w-0 flex-wrap items-center gap-x-2 gap-y-1">
                  <h1 className="min-w-0 [overflow-wrap:anywhere] font-serif text-3xl font-normal leading-tight tracking-normal text-white text-balance sm:text-4xl">
                    {formalName}
                  </h1>
                  <span className="inline-flex shrink-0 items-center gap-1.5 text-sm font-semibold text-[#D7DFE9]">
                    <ShieldCheck aria-hidden="true" className="size-4" />
                    Member
                  </span>
                </div>
                {subtitle ? <p className="text-sm text-[#90B4CC] sm:text-base">{subtitle}</p> : null}
                <p className="[overflow-wrap:anywhere] text-sm text-[#D7DFE9] sm:text-base">{member.email}</p>
              </div>
            </div>
          </CardContent>
        </Card>

        <section className="grid min-w-0 gap-3" aria-label="Membership overview">
          <div className="grid min-w-0 gap-3 sm:grid-cols-2">
            <MetricCard
              label="Points this school year"
              value={totalPoints ?? "—"}
              comparison={totalPoints === null ? "Points are unavailable right now" : "Across all point types"}
              tone="neutral"
              visual={<Award aria-hidden="true" className="size-10 stroke-[1.5]" />}
            />
            <MetricCard
              label="Retention requirements"
              value={progress ? `${progress.met}/${progress.required}` : "—"}
              comparison={progress ? STATUS_LABEL[progress.status] : "No requirements to show"}
              tone={progress?.status === "not_retained" ? "negative" : "positive"}
              visual={<Sparkles aria-hidden="true" className="size-10 stroke-[1.5]" />}
            />
          </div>
          {progress ? (
            <p className="px-1 text-sm leading-5 text-code-muted">
              {progress.met} of {progress.required} retention requirements met this school year.
            </p>
          ) : null}
        </section>

        <details id="check-in" open={openCode} className="group min-w-0 scroll-mt-24">
          <summary
            className={buttonVariants({
              variant: "outline",
              size: "sm",
              className: "min-h-11 w-fit cursor-pointer list-none gap-2 rounded-lg [&::-webkit-details-marker]:hidden",
            })}
          >
            <QrCode aria-hidden="true" />
            <span className="group-open:hidden">Show my check-in code</span>
            <span className="hidden group-open:inline">Hide check-in code</span>
            <ChevronDown className="transition-transform group-open:rotate-180 motion-reduce:transition-none" aria-hidden="true" />
          </summary>
          <div className="mt-3 max-w-sm">
            <MemberCodeCard memberId={actor.memberId} />
          </div>
        </details>

        <Card className="min-w-0 border border-code-line/25">
          <CardHeader>
            <CardTitle>Points by type</CardTitle>
            <CardDescription>Your recorded points for the current school year.</CardDescription>
          </CardHeader>
          <CardContent>
            {pointRows?.length ? (
              <ItemGroup className="divide-y divide-code-line/25 gap-0">
                {pointRows.map((row) => (
                  <Item key={row.pointTypeId} className="min-h-16 px-0" size="sm">
                    <ItemContent>
                      <ItemTitle className="whitespace-normal">{row.label}</ItemTitle>
                      {row.retention ? <ItemDescription>Counts toward retention</ItemDescription> : null}
                    </ItemContent>
                    <ItemActions>
                      <span className="font-sans font-semibold text-xl tabular-nums text-code-accent">{row.totalPoints}</span>
                      <span className="text-xs text-code-muted">pts</span>
                    </ItemActions>
                  </Item>
                ))}
              </ItemGroup>
            ) : (
              <EmptyState className="px-2 py-5">
                <EmptyStateIcon>
                  <Award aria-hidden="true" />
                </EmptyStateIcon>
                <EmptyStateTitle>Points are unavailable</EmptyStateTitle>
                <EmptyStateDescription>Try again later. Your profile and check-in code are still available.</EmptyStateDescription>
              </EmptyState>
            )}
          </CardContent>
        </Card>
      </div>

      <Card className="h-fit min-w-0 border border-code-line/25">
        <CardHeader>
          <CardTitle className="font-heading text-2xl font-normal leading-7 tracking-normal text-code-ink">Your details</CardTitle>
          <CardDescription className="text-base leading-6">Keep the information officers use for events up to date.</CardDescription>
        </CardHeader>
        <CardContent>
          <EditProfileForm
            values={{
              fullName: member.fullName ?? member.name ?? "",
              nickname: member.nickname ?? "",
              pronouns: member.pronouns ?? "",
              batch: member.batch ?? "",
              birthday: member.birthday ?? "",
              // birthday_private defaults to 1, so a member who never set a birthday has made no
              // choice yet — show them the default (public) rather than a stale opt-out.
              birthdayPublic: member.birthday ? !member.birthdayPrivate : true,
            }}
          />
        </CardContent>
      </Card>
    </div>
  )
}
