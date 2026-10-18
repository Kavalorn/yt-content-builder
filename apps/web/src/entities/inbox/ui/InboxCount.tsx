import { cn } from "@/shared/lib";
import { useInboxCount } from "../api/hooks";

/** Скільки непрочитаного з підписок — кружечком біля пункту навігації. Нуль — нічого. */
export function InboxCount({ className }: { className?: string }) {
  const { data } = useInboxCount();
  const unread = data?.unread ?? 0;
  if (unread === 0) return null;

  return (
    <span
      className={cn(
        "bg-primary text-primary-foreground min-w-4 rounded-full px-1 text-center text-[10px] leading-4 font-semibold tabular-nums",
        className,
      )}
      title={`${unread} непрочитаних із підписок`}
      aria-label={`${unread} непрочитаних`}
    >
      {unread > 99 ? "99+" : unread}
    </span>
  );
}
