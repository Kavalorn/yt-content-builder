import { useState } from "react";
import { ExternalLinkIcon, TrashIcon } from "lucide-react";
import { BellToggle, Button, Checkbox, ConfirmDialog, ErrorNote, InfoTip, Input, Note } from "@/shared/ui";
import { cn, fmt } from "@/shared/lib";
import type { NewsBoard, NewsSource } from "@/shared/api";
import {
  unitsOf,
  useAddFeed,
  useCopyNews,
  useDefaultSources,
  useDropSource,
  useNotifySource,
  useToggleSource,
} from "@/entities/news";
import { useActiveChannel } from "@/entities/youtube";

/**
 * Джерела стрічки.
 *
 * Три заведені одразу, і не для наочності: кожне перевірене запитом із цієї
 * машини. Reddit сюди не потрапив саме тому, що відповів 403 — і на `.json`, і
 * на `.rss`: без зареєстрованого OAuth-застосунку його не читати, а джерело,
 * яке завжди падає, гірше за його відсутність.
 *
 * Додати можна будь-яку стрічку RSS чи Atom — блог компанії, arXiv, галузеве
 * видання. Адреса перевіряється одразу, бо адреса блогу й адреса його стрічки
 * це різні речі, і плутають їх постійно.
 *
 * Медіана поруч із джерелом — те, з чим порівнюється кожен його матеріал.
 * Стрічки без оцінок (звичайний RSS) її не мають і не матимуть: вони кажуть,
 * що матеріал вийшов, але не кажуть, чи він зайшов.
 *
 * Список — обраного каналу. Новий канал технічних джерел сам не отримує: ніша
 * в нього може бути будь-яка, тож стандартні стрічки — кнопкою, як і список
 * сусіда.
 *
 * Клік по джерелу лишає в стрічці тільки його, повторний — знову всі. Це той
 * самий відбір, що й у рядку над стрічкою: вибране тут видно й там.
 */
export function NewsSources({
  board,
  selected = null,
  onSelect,
}: {
  board: NewsBoard;
  /** Джерело, до якого звужена стрічка; `null` — усі. */
  selected?: string | null;
  onSelect?: (sourceId: string | null) => void;
}) {
  const [url, setUrl] = useState("");
  const add = useAddFeed();

  const submit = () => {
    const value = url.trim();
    if (!value) return;
    add.mutate(value, { onSuccess: () => setUrl("") });
  };

  return (
    <div className="grid gap-3">
      <div className="flex gap-2">
        <Input
          value={url}
          placeholder="адреса RSS або Atom"
          onChange={(e) => setUrl(e.target.value)}
          onKeyDown={(e) => {
            if (e.key === "Enter") submit();
          }}
        />
        <Button variant="outline" disabled={add.isPending || !url.trim()} onClick={submit}>
          {add.isPending ? "перевіряю…" : "Додати"}
        </Button>
      </div>

      <ErrorNote error={add.error} />

      {board.sources.length === 0 ? (
        <EmptySources />
      ) : (
        <div className="grid gap-1">
          {board.sources.map((source) => (
            <Row
              key={source.id}
              source={source}
              selected={selected === source.id}
              onSelect={onSelect && (() => onSelect(selected === source.id ? null : source.id))}
            />
          ))}
        </div>
      )}

      <Note className="flex items-center gap-1 text-xs">
        квоти YouTube не витрачають
        <InfoTip>
          Це чужі відкриті API та стрічки. Reddit недоступний: він віддає 403 без зареєстрованого
          застосунку.
        </InfoTip>
      </Note>
    </div>
  );
}

/** Порожній список каналу: стандартні стрічки кнопкою або список сусіда. */
function EmptySources() {
  const { active, channels } = useActiveChannel();
  const defaults = useDefaultSources();
  const copy = useCopyNews();
  const others = channels.filter((c) => c.id !== active);

  return (
    <div className="grid gap-2">
      <Note className="text-sm">Джерел у цього каналу ще немає.</Note>
      <div className="flex flex-wrap items-center gap-2">
        <Button
          size="sm"
          variant="outline"
          disabled={defaults.isPending}
          title="Hacker News, Techmeme і Lobsters увімкненими, GitHub — вимкненим"
          onClick={() => defaults.mutate()}
        >
          Стандартні джерела
        </Button>
        {others.map((c) => (
          <Button key={c.id} size="sm" variant="ghost" disabled={copy.isPending} onClick={() => copy.mutate(c.id)}>
            як у «{c.title}»
          </Button>
        ))}
      </div>
      <ErrorNote error={defaults.error ?? copy.error} />
    </div>
  );
}

/** Заведені при першому запуску прибрати не можна — лише вимкнути галочкою. */
const BUILT_IN = new Set(["hn", "lobsters", "techmeme", "github"]);

function Row({
  source,
  selected,
  onSelect,
}: {
  source: NewsSource;
  selected: boolean;
  /** Звузити стрічку до цього джерела або, якщо вже звужена, повернути всі. */
  onSelect?: () => void;
}) {
  const toggle = useToggleSource();
  const notify = useNotifySource();
  const drop = useDropSource();
  const [asking, setAsking] = useState(false);

  return (
    <div
      className={cn(
        "flex items-center gap-2 rounded-md px-2 py-1.5 transition-colors",
        selected ? "bg-primary/10 ring-primary/30 ring-1" : "hover:bg-accent/40",
        !source.enabled && "opacity-50",
      )}
    >
      <Checkbox
        checked={source.enabled}
        disabled={toggle.isPending}
        title={source.enabled ? "читається" : "пропускається"}
        onCheckedChange={(next) => toggle.mutate({ id: source.id, enabled: next === true })}
      />

      <button
        type="button"
        className="grid min-w-0 flex-1 cursor-pointer text-left disabled:cursor-default"
        disabled={!onSelect}
        aria-pressed={onSelect ? selected : undefined}
        title={onSelect ? (selected ? "показати всі джерела" : "лише це джерело") : undefined}
        onClick={onSelect}
      >
        <span className={cn("truncate text-sm", selected && "text-primary font-medium")}>{source.title}</span>
        <span className="text-muted-foreground truncate text-xs">
          {source.median
            ? `типово ${source.median} ${unitsOf(source.kind).base} · ${source.sample} у базі`
            : source.kind === "rss"
              ? "без оцінок — тільки свіжість"
              : `бази ще немає (${source.sample} з 8)`}
          {source.fresh > 0 && ` · ${source.fresh} у вікні`}
          {source.checkedAt && ` · ${fmt.hhmm(source.checkedAt)}`}
        </span>
        {source.error && <span className="text-warning truncate text-xs">{source.error}</span>}
      </button>

      <BellToggle
        on={source.notify}
        disabled={notify.isPending}
        onToggle={() => notify.mutate({ id: source.id, notify: !source.notify })}
      />

      {source.url && (
        <a
          href={source.url}
          target="_blank"
          rel="noreferrer"
          className="text-muted-foreground hover:text-foreground p-1"
          title="відкрити стрічку"
        >
          <ExternalLinkIcon className="size-4" />
        </a>
      )}

      {!BUILT_IN.has(source.id) && (
        <Button
          variant="ghost"
          size="sm"
          disabled={drop.isPending}
          title="прибрати джерело разом із його матеріалами"
          onClick={() => setAsking(true)}
        >
          <TrashIcon />
        </Button>
      )}

      <ConfirmDialog
        open={asking}
        action="Прибрати"
        busy={drop.isPending}
        error={drop.error}
        onConfirm={() => drop.mutate(source.id, { onSuccess: () => setAsking(false) })}
        onCancel={() => {
          drop.reset();
          setAsking(false);
        }}
      >
        <b className="text-foreground">«{source.title}»</b> зникне зі списку разом зі своїми статтями.
      </ConfirmDialog>
    </div>
  );
}
