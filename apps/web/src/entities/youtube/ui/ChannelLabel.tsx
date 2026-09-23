import { useState } from "react";
import type { ChannelState, YouTubeChannel } from "@/shared/api";
import { cn } from "@/shared/lib";

/**
 * Канал очима людини: аватар, назва й пошта акаунта.
 *
 * Пошта стоїть під назвою скрізь, де показано канал, а не лише в
 * налаштуваннях. Каналів кілька, і в кожного свій Google-акаунт: коли згода
 * протухне, Google спитає, яким акаунтом увійти, — і відповідь має бути перед
 * очима там, де людина про це дізналась.
 */

/** Стан згоди словами — те, що крапка на аватарі каже кольором. */
export const STATE_LABELS: Record<ChannelState, string> = {
  ok: "на ходу",
  broken: "потрібна нова згода",
  off: "від'єднано",
};

const SIZES = {
  sm: "size-6 text-[10px]",
  md: "size-8 text-xs",
  lg: "size-11 text-sm",
} as const;

type Look = Pick<YouTubeChannel, "title" | "thumb" | "state">;

/**
 * Аватар каналу.
 *
 * Крапка в куті — лише коли щось не так: на ходу канал нічого не просить, і
 * зелена крапка на кожному аватарі була б шумом. Сама крапка — не єдине
 * джерело правди: поруч завжди є те саме словами.
 */
export function ChannelAvatar({
  channel,
  size = "md",
  className,
}: {
  channel: Look;
  size?: keyof typeof SIZES;
  className?: string;
}) {
  // Аватар живе на серверах YouTube і може не відкритись — тоді літера.
  const [failed, setFailed] = useState(false);
  const letter = channel.title.trim().charAt(0).toUpperCase() || "?";

  return (
    <span
      className={cn(
        "bg-secondary text-secondary-foreground relative inline-grid shrink-0 place-items-center rounded-full font-semibold",
        SIZES[size],
        className,
      )}
    >
      {channel.thumb && !failed ? (
        <img
          src={channel.thumb}
          alt=""
          referrerPolicy="no-referrer"
          className="size-full rounded-full object-cover"
          onError={() => setFailed(true)}
        />
      ) : (
        letter
      )}
      {channel.state !== "ok" && (
        <span
          aria-hidden
          className={cn(
            "ring-background absolute -right-0.5 -bottom-0.5 size-2.5 rounded-full ring-2",
            channel.state === "broken" ? "bg-warning" : "bg-muted-foreground",
          )}
        />
      )}
    </span>
  );
}

/** Аватар, назва й пошта — найкоротше, чим можна назвати канал без двозначності. */
export function ChannelLabel({
  channel,
  size = "md",
  className,
}: {
  channel: Look & Pick<YouTubeChannel, "email">;
  size?: keyof typeof SIZES;
  className?: string;
}) {
  return (
    <span className={cn("flex min-w-0 items-center gap-2.5", className)}>
      <ChannelAvatar channel={channel} size={size} />
      <span className="grid min-w-0 text-left leading-tight">
        <span className="truncate text-sm font-medium">{channel.title}</span>
        <span className="text-muted-foreground truncate text-xs">
          {channel.email ?? "пошта акаунта невідома"}
        </span>
      </span>
    </span>
  );
}
