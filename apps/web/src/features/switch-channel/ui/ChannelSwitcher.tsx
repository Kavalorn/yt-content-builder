"use client";

import Link from "next/link";
import { ChevronsUpDownIcon, LoaderIcon, PlusIcon, Settings2Icon } from "lucide-react";
import {
  ChannelAvatar,
  ChannelLabel,
  STATE_LABELS,
  useConsent,
  useSwitchChannel,
  useYouTube,
} from "@/entities/youtube";
import { cn } from "@/shared/lib";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuRadioGroup,
  DropdownMenuRadioItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/shared/ui";

/**
 * Перемикач каналів у шапці.
 *
 * Стоїть у рамі, а не на сторінці, бо обраний канал — контекст усього, що
 * видно: список задач, календар, аналітика й те, для кого заводиться нове
 * відео. Змінити його з будь-якого екрана — так само буденно, як перейти між
 * розділами.
 *
 * У списку під кожним каналом — пошта його акаунта. Каналів кілька, акаунтів
 * теж, і без пошти перед очима легко переплутати, який канал на якому
 * акаунті, — а це те, що спитає Google, щойно згоду треба буде поновити.
 *
 * Перемикання не чіпає вже заведених відео: кожне пам'ятає свій канал і поїде
 * туди, хай який обраний.
 */
export function ChannelSwitcher() {
  const consent = useConsent();
  const { data: status } = useYouTube(consent.waiting);
  const change = useSwitchChannel();

  if (!status) return null;

  const current = status.channel;

  // Каналу ще немає — перемикати нема між чим, лишається запросити перший.
  if (!current) {
    return (
      <Link
        href="/settings#channels"
        className="border-warning/40 text-warning hover:bg-warning/10 rounded-full border px-3 py-1 text-xs transition-colors"
      >
        підключити канал
      </Link>
    );
  }

  const busy = change.isPending || consent.waiting;

  return (
    <DropdownMenu>
      <DropdownMenuTrigger
        className={cn(
          "hover:bg-accent/60 data-[state=open]:bg-accent/60 focus-visible:ring-ring/50 flex max-w-56 items-center gap-2 rounded-full border py-1 pr-2.5 pl-1 text-sm transition-colors outline-none focus-visible:ring-[3px]",
          current.state !== "ok" && "border-warning/40",
        )}
        title={current.email ? `${current.title} · ${current.email}` : current.title}
      >
        <ChannelAvatar channel={current} size="sm" />
        <span className="truncate font-medium">{current.title}</span>
        {busy ? (
          <LoaderIcon className="size-3.5 shrink-0 animate-spin opacity-60" />
        ) : (
          <ChevronsUpDownIcon className="size-3.5 shrink-0 opacity-60" />
        )}
      </DropdownMenuTrigger>

      <DropdownMenuContent align="end" className="w-80">
        <DropdownMenuLabel>Канал — для нього нові відео, його список і аналітика</DropdownMenuLabel>

        <DropdownMenuRadioGroup
          value={status.active ?? ""}
          onValueChange={(id) => {
            if (id !== status.active) change.mutate(id);
          }}
        >
          {status.channels.map((channel) => (
            <DropdownMenuRadioItem key={channel.id} value={channel.id} className="py-2">
              <span className="grid min-w-0 flex-1 gap-1">
                <ChannelLabel channel={channel} />
                <span className="text-muted-foreground flex gap-2 pl-[2.625rem] text-[11px]">
                  <span>{channel.jobs} відео</span>
                  {channel.state !== "ok" && (
                    <span className={channel.state === "broken" ? "text-warning" : undefined}>
                      · {STATE_LABELS[channel.state]}
                    </span>
                  )}
                  {!channel.app && <span className="text-warning">· без відео-аппи</span>}
                </span>
              </span>
            </DropdownMenuRadioItem>
          ))}
        </DropdownMenuRadioGroup>

        <DropdownMenuSeparator />

        <DropdownMenuItem
          disabled={!status.configured || consent.busy}
          onSelect={() => consent.open()}
        >
          <PlusIcon />
          {consent.waitingFor(null) ? "чекаю згоди в сусідній вкладці…" : "Додати канал"}
        </DropdownMenuItem>

        <DropdownMenuItem asChild>
          <Link href={`/settings?channel=${current.id}#channels`}>
            <Settings2Icon />
            Налаштування «{current.title}»
          </Link>
        </DropdownMenuItem>

        <DropdownMenuItem asChild>
          <Link href="/settings#channels">
            <Settings2Icon />
            Керувати каналами
          </Link>
        </DropdownMenuItem>
      </DropdownMenuContent>
    </DropdownMenu>
  );
}
