"use client"

import Link from "next/link"
import { Bell, Check } from "lucide-react"
import { useTransition } from "react"
import type { FeedItem } from "@/db/repositories/notifications"
import { Item, ItemActions, ItemContent, ItemDescription, ItemMedia, ItemTitle } from "@/components/codeponents/item"
import { cn } from "@/lib/utils"
import { markNotificationReadAction } from "./actions"

/** A Codeponents item row. Opening an unread notification marks it read, as the bell does. */
export function NotificationRow({ item, when }: { item: FeedItem; when: string }) {
  const [, startTransition] = useTransition()
  const unread = item.readAt === null
  const body = (
    <>
      <ItemMedia className={cn("size-10 rounded-xl", unread ? "bg-code-accent-soft text-code-accent" : "bg-code-quiet text-code-muted")}>
        {unread ? <Bell aria-hidden="true" className="size-4" /> : <Check aria-hidden="true" className="size-4" />}
      </ItemMedia>
      <ItemContent className="gap-1">
        <div className="flex min-w-0 flex-wrap items-baseline justify-between gap-x-3 gap-y-1">
          <ItemTitle className="min-w-0 whitespace-normal [overflow-wrap:anywhere]">{item.title}</ItemTitle>
          <ItemActions className="ml-0 sm:ml-auto">
            <time className="shrink-0 text-xs text-code-muted">{when}</time>
          </ItemActions>
        </div>
        <ItemDescription className="line-clamp-2 text-sm leading-5 [overflow-wrap:anywhere]">
          {item.body}
        </ItemDescription>
        {unread ? <span className="sr-only">Unread.</span> : null}
      </ItemContent>
    </>
  )

  if (!item.href) {
    return (
      <Item variant="default" size="sm" className="min-h-20 rounded-xl px-3 py-3">
        {body}
      </Item>
    )
  }

  return (
    <Item
      asChild
      interactive
      variant="default"
      size="sm"
      className="min-h-20 rounded-xl px-3 py-3"
    >
      <Link
        href={item.href}
        onClick={() => {
          if (unread) startTransition(() => void markNotificationReadAction(item.id))
        }}
      >
        {body}
      </Link>
    </Item>
  )
}
