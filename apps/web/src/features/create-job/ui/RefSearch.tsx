"use client";

import { CheckIcon, ExternalLinkIcon, LoaderIcon, PlusIcon, RefreshCwIcon, SearchIcon } from "lucide-react";
import type { FoundRefKind } from "@/shared/api";
import { cn, useNow } from "@/shared/lib";
import { Button, InfoTip, Note, Popover, PopoverContent, PopoverTrigger, Skeleton } from "@/shared/ui";
import { PaidConfirm } from "@/entities/profile";
import { useRefSearch, type RefSearchState } from "../model/use-ref-search";

const KIND: Record<FoundRefKind, string> = {
  announcement: "анонс",
  paper: "дослідження",
  repo: "репозиторій",
  docs: "документація",
  benchmark: "бенчмарк",
  news: "новина",
  analysis: "аналіз",
  other: "",
};

const hostOf = (url: string) => {
  try {
    return new URL(url).hostname.replace(/^www\./, "");
  } catch {
    return url;
  }
};

/**
 * «Знайти» біля поля «Референси»: список знайденого виїжджає поверх форми під
 * кнопкою. Кожну сторінку можна відкрити й додати окремо, або всі разом.
 */
export function RefSearch() {
  const search = useRefSearch();

  return (
    <Popover open={search.open} onOpenChange={search.setOpen}>
      <PopoverTrigger asChild>
        <Button
          variant="ghost"
          size="sm"
          className={cn("text-primary -my-1 h-6 gap-1 px-1.5 text-xs", search.open && "bg-accent")}
          disabled={Boolean(search.blocked)}
          title={search.blocked ?? undefined}
        >
          {search.busy ? <LoaderIcon className="size-3 animate-spin" /> : <SearchIcon className="size-3" />}
          знайти
        </Button>
      </PopoverTrigger>

      <PopoverContent
        side="bottom"
        align="end"
        sideOffset={6}
        aria-label="знайдені референси"
        onOpenAutoFocus={(e) => e.preventDefault()}
        className="data-[side=bottom]:slide-in-from-top-2 grid max-h-[min(75vh,38rem)] w-[min(92vw,34rem)] content-start gap-3 overflow-y-auto p-3"
      >
        <FoundCard search={search} />
      </PopoverContent>

      <PaidConfirm model={search.ask} onCancel={search.cancel} onConfirm={search.confirm} />
    </Popover>
  );
}

function FoundCard({ search }: { search: RefSearchState }) {
  const { found, busy, error } = search;
  const shown = busy ? null : found;

  return (
    <>
      <Header search={search} />

      {busy && <Rows />}

      {shown && shown.result.found.length > 0 && (
        <ul className="-mx-1 grid gap-0.5">
          {shown.result.found.map((ref) => {
            const added = search.added(ref);
            return (
              <li key={ref.url} className="flex items-start gap-2 rounded-md px-2 py-1.5">
                <span className="grid min-w-0 flex-1 gap-0.5">
                  <a
                    href={ref.url}
                    target="_blank"
                    rel="noreferrer"
                    className="hover:text-primary inline-flex min-w-0 items-center gap-1 text-sm leading-snug"
                    title={ref.url}
                  >
                    <span className="truncate">{ref.title}</span>
                    <ExternalLinkIcon className="text-muted-foreground size-3 shrink-0" />
                  </a>
                  <span className="text-muted-foreground flex flex-wrap items-center gap-x-1.5 text-xs">
                    <span>{hostOf(ref.url)}</span>
                    {KIND[ref.kind] && <span>· {KIND[ref.kind]}</span>}
                    {!ref.opened && <span className="text-warning">· не відкривалась</span>}
                  </span>
                  {ref.note && (
                    <span className="text-muted-foreground line-clamp-2 text-xs leading-snug">{ref.note}</span>
                  )}
                </span>
                {added ? (
                  <CheckIcon className="text-primary mt-1 size-3.5 shrink-0" aria-label="додано" />
                ) : (
                  <Button
                    variant="outline"
                    size="sm"
                    className="h-6 shrink-0 px-1.5 text-xs"
                    disabled={search.room <= 0}
                    title={search.room <= 0 ? "більше посилань на одне відео не можна" : "у «Референси»"}
                    onClick={() => search.add(ref)}
                  >
                    <PlusIcon className="size-3" />
                    додати
                  </Button>
                )}
              </li>
            );
          })}
        </ul>
      )}

      {error && !busy && (
        <div className="flex flex-wrap items-center gap-x-2 gap-y-1">
          <span className="text-destructive text-xs">{error.message}</span>
          <Button variant="ghost" size="sm" className="h-6 px-1.5 text-xs" onClick={search.run}>
            ще раз
          </Button>
        </div>
      )}

      {!found && !busy && !error && (
        <Button
          variant="outline"
          size="sm"
          className="justify-self-start"
          disabled={Boolean(search.blocked)}
          onClick={search.run}
        >
          <SearchIcon />
          шукати
        </Button>
      )}

      {shown && <Footer search={search} />}
    </>
  );
}

/** Що зараз — і «шукати знову». */
function Header({ search }: { search: RefSearchState }) {
  const now = useNow(search.busy, 1000);
  const result = search.busy ? null : search.found?.result;

  let what: string;
  if (search.busy) {
    const seconds = search.startedAt ? Math.max(0, Math.round((now - search.startedAt) / 1000)) : 0;
    what = `шукаю й перевіряю сторінки · ${seconds} с`;
  } else if (result) {
    const from = result.basis === "title" ? "від назви й опису" : "від референсів";
    what = result.found.length > 0 ? `знайдено ${result.found.length} · ${from}` : `нічого вартого не знайшлось · ${from}`;
    if (search.stale) what += " · форма змінилась";
  } else {
    what = "референси з мережі";
  }

  return (
    <div className="flex items-center gap-1.5">
      {search.busy && <LoaderIcon className="text-muted-foreground size-3 animate-spin" />}
      <span className="text-muted-foreground min-w-0 truncate text-xs">{what}</span>
      <InfoTip>
        <p>
          Модель шукає в мережі від того, що вже у формі: субтитрів чужого відео YouTube, статей, звіту дослідження, а
          немає нічого — від назви й опису. Спершу першоджерела (анонс, стаття, репозиторій, документація, бенчмарк),
          далі те, чого бракує: цифри, незалежні тести, критика, що сталося потім.
        </p>
        <p>
          Кожну сторінку модель відкриває й перевіряє, що там справді є. «Не відкривалась» — адресу модель назвала, але
          не відкрила: перевірте її, перш ніж додавати.
        </p>
        <p>
          «Додати» кладе рядок у «Референси»: посилання й примітку, що звідти взяти, — її читатиме сценарист. Модель —
          та, що нижче в «Моделях» стоїть на «Сценарій». Пошук триває кілька хвилин.
        </p>
      </InfoTip>
      {search.found && !search.busy && (
        <Button
          variant="ghost"
          size="sm"
          className="ml-auto h-6 shrink-0 px-1.5 text-xs"
          disabled={Boolean(search.blocked)}
          onClick={search.run}
        >
          <RefreshCwIcon className="size-3" />
          шукати знову
        </Button>
      )}
    </div>
  );
}

/** Заготовка списку, поки модель шукає: картка не стрибає, коли він з'явиться. */
function Rows() {
  const widths = ["w-10/12", "w-3/4", "w-11/12", "w-2/3", "w-9/12"];
  return (
    <div className="grid gap-3 py-1" aria-hidden>
      {widths.map((w, i) => (
        <div key={i} className="grid gap-1.5">
          <Skeleton className={cn("h-4", w)} />
          <Skeleton className="h-3 w-1/2" />
        </div>
      ))}
    </div>
  );
}

/** «Додати всі», непрочитане й чим шукали — знизу. */
function Footer({ search }: { search: RefSearchState }) {
  const result = search.found!.result;
  const failed = result.refs.filter((r) => !r.read);
  const count = Math.min(search.left.length, Math.max(0, search.room));

  return (
    <div className="text-muted-foreground grid gap-1.5 border-t pt-2 text-xs">
      {failed.map((ref) => (
        <Note key={ref.url} className="text-xs" title={ref.url}>
          <span className="text-warning">не прочитано</span> {hostOf(ref.url)}
          {ref.why && ` — ${ref.why}`}
        </Note>
      ))}

      <div className="flex items-center gap-2">
        {result.found.length > 0 && (
          <Button
            variant="outline"
            size="sm"
            className="h-6 px-1.5 text-xs"
            disabled={count === 0}
            title={
              search.left.length > search.room
                ? `влізе лише ${Math.max(0, search.room)} — більше посилань на одне відео не можна`
                : undefined
            }
            onClick={search.addAll}
          >
            <PlusIcon className="size-3" />
            {search.left.length === 0 ? "усі додано" : `додати всі · ${count}`}
          </Button>
        )}
        <span className="ml-auto shrink-0" title="модель «Сценарію» у формі">
          {result.modelTitle} · {Math.max(1, Math.round(result.durationMs / 1000))} с
        </span>
      </div>
    </div>
  );
}
