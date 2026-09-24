import { useState } from "react";
import { ExternalLinkIcon, TrashIcon } from "lucide-react";
import { Button, Checkbox, ErrorNote, InfoTip, Input, Note } from "@/shared/ui";
import { cn, fmt } from "@/shared/lib";
import type { TrendBoard, TrendChannel } from "@/shared/api";
import {
  useCopyTrends,
  useFollowChannel,
  useToggleChannel,
  useUnfollowChannel,
} from "@/entities/trend";
import { useActiveChannel } from "@/entities/youtube";

/**
 * Ніша — це список каналів, і останнє слово в ньому за людиною.
 *
 * Знайти кандидатів уміє сусідня панель, але вирішувати, хто з них справді
 * твоя ніша, машині нема з чого: «схожі канали» YouTube через API не віддає з
 * 2023 року, а видача за словами однаково притягує і сусідні теми. Зате
 * список, складений один раз, далі обходиться сам і без нагляду.
 *
 * Медіана поруч із каналом — не статистика заради статистики. Це те, з чим
 * порівнюється кожне його свіже відео, і поки її немає, канал у дошку нічого
 * не дає. Тому вона й показується: інакше «чому цього каналу не видно» —
 * питання без відповіді.
 *
 * Список — обраного каналу: у кожного нашого каналу своя ніша. Порожній список
 * нового каналу можна взяти в сусіда — для каналу в тій самій ніші це вечір
 * пошуку, який не треба повторювати.
 */
export function TrendSources({ board }: { board: TrendBoard }) {
  const [query, setQuery] = useState("");
  const follow = useFollowChannel();

  const add = () => {
    const value = query.trim();
    if (!value) return;
    follow.mutate(value, { onSuccess: () => setQuery("") });
  };

  return (
    <div className="grid gap-3">
      <div className="flex gap-2">
        <Input
          value={query}
          placeholder="посилання на канал або @ручка"
          onChange={(e) => setQuery(e.target.value)}
          onKeyDown={(e) => {
            if (e.key === "Enter") add();
          }}
        />
        <Button variant="outline" disabled={follow.isPending || !query.trim()} onClick={add}>
          Додати
        </Button>
      </div>

      <ErrorNote error={follow.error} />

      {follow.data?.added === false && (
        <Note className="text-xs">«{follow.data.channel.title}» уже в списку.</Note>
      )}

      {board.channels.length === 0 ? (
        <div className="grid gap-2">
          <Note className="flex items-center gap-1 text-sm">
            Поки порожньо — знайдіть канали пошуком вище
            <InfoTip>
              Двадцять-сорок каналів своєї ніші — і дошка почне показувати не «багато переглядів», а
              «незвично багато для цього автора».
            </InfoTip>
          </Note>
          <CopyFrom />
        </div>
      ) : (
        <div className="grid gap-1">
          {board.channels.map((channel) => (
            <Row key={channel.id} channel={channel} />
          ))}
        </div>
      )}

      <Note className="flex items-center gap-1 text-xs">
        обхід каналу — 2 одиниці квоти
        <InfoTip>
          Список завантажень і статистика пачкою. Поле приймає посилання з адресного рядка, @ручку
          або голий <code>UC…</code>; шукати словами — панеллю вище.
        </InfoTip>
      </Note>
    </div>
  );
}

/** Узяти список конкурентів в іншого нашого каналу — приховане в кожного своє. */
function CopyFrom() {
  const { active, channels } = useActiveChannel();
  const copy = useCopyTrends();
  const others = channels.filter((c) => c.id !== active);
  if (others.length === 0) return null;

  return (
    <div className="flex flex-wrap items-center gap-2">
      <span className="text-muted-foreground text-xs">або взяти список у</span>
      {others.map((c) => (
        <Button
          key={c.id}
          size="sm"
          variant="outline"
          disabled={copy.isPending}
          onClick={() => copy.mutate(c.id)}
        >
          «{c.title}»
        </Button>
      ))}
      {copy.data?.added === 0 && (
        <Note className="text-xs">там теж порожньо</Note>
      )}
      <ErrorNote error={copy.error} />
    </div>
  );
}

function Row({ channel }: { channel: TrendChannel }) {
  const toggle = useToggleChannel();
  const remove = useUnfollowChannel();

  return (
    <div
      className={cn(
        "hover:bg-accent/40 flex items-center gap-2 rounded-md px-2 py-1.5 transition-colors",
        !channel.enabled && "opacity-50",
      )}
    >
      <Checkbox
        checked={channel.enabled}
        disabled={toggle.isPending}
        title={channel.enabled ? "у обході" : "пропускається"}
        onCheckedChange={(next) => toggle.mutate({ id: channel.id, enabled: next === true })}
      />

      <div className="grid min-w-0 flex-1">
        <a
          href={channel.url}
          target="_blank"
          rel="noreferrer"
          className="truncate text-sm hover:underline"
        >
          {channel.title}
        </a>
        <span className="text-muted-foreground truncate text-xs">
          {channel.median
            ? `медіана ${fmt.count(channel.median)} · ${channel.sample} відео в базі`
            : `бази ще немає (${channel.sample} з 5 дозрілих)`}
          {channel.fresh > 0 && ` · ${channel.fresh} свіжих`}
        </span>
        {channel.error && <span className="text-warning truncate text-xs">{channel.error}</span>}
      </div>

      <a
        href={channel.url}
        target="_blank"
        rel="noreferrer"
        className="text-muted-foreground hover:text-foreground p-1"
        title="відкрити канал"
      >
        <ExternalLinkIcon className="size-4" />
      </a>

      <Button
        variant="ghost"
        size="sm"
        disabled={remove.isPending}
        title="прибрати зі списку разом із зібраним"
        onClick={() => remove.mutate(channel.id)}
      >
        <TrashIcon />
      </Button>
    </div>
  );
}
