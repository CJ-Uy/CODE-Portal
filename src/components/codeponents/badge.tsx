import * as React from "react"
import { cva, type VariantProps } from "class-variance-authority"
import { cn } from "@/lib/utils"

const codeBadgeVariants = cva(
  "inline-flex min-h-0 items-center gap-1.5 text-xs leading-4 font-medium",
  {
    variants: {
      tone: {
        neutral: "text-code-muted",
        info: "text-code-accent",
        positive: "text-code-positive",
        warning: "text-code-warning",
        danger: "text-code-danger",
      },
      appearance: {
        minimal: "",
        tinted: "",
      },
    },
    defaultVariants: {
      tone: "neutral",
      appearance: "tinted",
    },
  }
)

type LegacyBadgeVariant =
  | "default"
  | "secondary"
  | "success"
  | "warn"
  | "info"
  | "outline"
type BadgeVariantProps = VariantProps<typeof codeBadgeVariants> & {
  variant?: LegacyBadgeVariant
}

const legacyTone = {
  default: "info",
  secondary: "neutral",
  success: "positive",
  warn: "warning",
  info: "info",
  outline: "neutral",
} as const

function badgeVariants({ tone, appearance, variant }: BadgeVariantProps = {}) {
  const resolvedTone = tone ?? (variant ? legacyTone[variant] : undefined)
  const resolvedAppearance =
    appearance ?? (variant === "outline" ? "minimal" : undefined)
  return cn(codeBadgeVariants({ tone: resolvedTone, appearance: resolvedAppearance }))
}

export interface BadgeProps
  extends React.ComponentProps<"span">, BadgeVariantProps {
  /** Show a small semantic dot before the status text. */
  dot?: boolean
}

const indicatorTone = {
  neutral: "bg-code-muted",
  info: "bg-code-accent",
  positive: "bg-code-positive",
  warning: "bg-code-warning",
  danger: "bg-code-danger",
} as const

function Badge({ className, tone, appearance, variant, dot = false, children, ...props }: BadgeProps) {
  const resolvedTone = tone ?? (variant ? legacyTone[variant] : undefined)
  const resolvedAppearance =
    appearance ?? (variant === "outline" ? "minimal" : undefined)
  return (
    <span
      data-appearance={resolvedAppearance ?? "tinted"}
      data-slot="badge"
      data-tone={resolvedTone ?? "neutral"}
      className={cn(
        badgeVariants({
          tone: resolvedTone,
          appearance: resolvedAppearance,
          variant,
        }),
        className
      )}
      {...props}
    >
      {dot ? <span aria-hidden="true" className={cn("size-1.5 shrink-0 rounded-full", indicatorTone[resolvedTone ?? "neutral"])} /> : null}
      {children}
    </span>
  )
}

export { Badge, badgeVariants }
