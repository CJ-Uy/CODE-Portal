import { Award, CalendarCheck, CalendarPlus, ChartColumn, ClipboardList, MessageSquareText, QrCode, ScanLine, Send, Smartphone, type LucideIcon } from "lucide-react";
import type { BadgeProps } from "@/components/codeponents/badge";
import type { GuideAudience, GuideIcon } from "@/lib/guides/content";

export const GUIDE_ICONS: Record<GuideIcon, LucideIcon> = {
	"qr-code": QrCode,
	"calendar-check": CalendarCheck,
	"message-square": MessageSquareText,
	award: Award,
	"calendar-plus": CalendarPlus,
	scan: ScanLine,
	clipboard: ClipboardList,
	send: Send,
	chart: ChartColumn,
	smartphone: Smartphone,
};

export const AUDIENCE_TONE: Record<GuideAudience, NonNullable<BadgeProps["tone"]>> = {
	member: "neutral",
	organizer: "info",
	admin: "warning",
};
