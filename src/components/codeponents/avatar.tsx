import * as React from "react"
import { Avatar as AvatarPrimitive } from "radix-ui"
import { UserRound } from "lucide-react"
import { cn } from "@/lib/utils"

type AvatarProps = React.ComponentProps<typeof AvatarPrimitive.Root> & {
  /** Compatibility props for the app's one-piece member avatar. */
  image?: string | null
  name?: string | null
  size?: "sm" | "md"
}

function Avatar({
  className,
  image,
  name,
  size,
  children,
  ...props
}: AvatarProps) {
  const legacy = image !== undefined || name !== undefined || size !== undefined
  if (legacy) {
    const label = name?.trim() || "Unknown member"
    const initials = (name ?? "")
      .trim()
      .split(/\s+/)
      .filter(Boolean)
      .slice(0, 2)
      .map((part) => part[0]?.toUpperCase())
      .join("")
    const small = size === "sm"

    return (
      <AvatarPrimitive.Root
        data-slot="avatar"
        aria-label={label}
        className={cn(
          "relative inline-flex shrink-0 items-center justify-center overflow-hidden rounded-full bg-code-accent-soft",
          small ? "size-7 text-[0.65rem]" : "size-9 text-xs",
          className
        )}
        {...props}
      >
        {image ? (
          <AvatarPrimitive.Image src={image} alt="" className="size-full object-cover" />
        ) : null}
        <AvatarPrimitive.Fallback
          className="flex size-full items-center justify-center font-semibold text-code-accent"
          delayMs={150}
        >
          {initials || (
            <UserRound
              className={small ? "size-3.5" : "size-4"}
              aria-hidden="true"
            />
          )}
        </AvatarPrimitive.Fallback>
      </AvatarPrimitive.Root>
    )
  }

  return (
    <AvatarPrimitive.Root
      data-slot="avatar"
      className={cn(
        "relative flex size-10 shrink-0 overflow-hidden rounded-full bg-code-accent-soft",
        className
      )}
      {...props}
    >
      {children}
    </AvatarPrimitive.Root>
  )
}

function AvatarImage({
  className,
  ...props
}: React.ComponentProps<typeof AvatarPrimitive.Image>) {
  return (
    <AvatarPrimitive.Image
      data-slot="avatar-image"
      className={cn("size-full object-cover", className)}
      {...props}
    />
  )
}

function AvatarFallback({
  className,
  ...props
}: React.ComponentProps<typeof AvatarPrimitive.Fallback>) {
  return (
    <AvatarPrimitive.Fallback
      data-slot="avatar-fallback"
      className={cn(
        "flex size-full items-center justify-center bg-code-accent-soft text-xs font-medium text-code-accent",
        className
      )}
      {...props}
    />
  )
}

export { Avatar, AvatarFallback, AvatarImage }
