"use client";

import {
  ArrowLeftIcon,
  ChevronDownIcon,
  ExternalLinkIcon,
  LoaderIcon,
  RefreshCwIcon,
} from "lucide-react";
import { Button, ErrorNote, InfoTip, Note, Skeleton } from "@/shared/ui";
import { cn, fmt, useNow } from "@/shared/lib";
import type { StoryFit } from "@/shared/api";
import { useSummaryModel } from "@/entities/news";
import { ModelPicker, type ProfileChoice } from "@/entities/profile";
import { useDefaults } from "@/entities/settings";
import { FIT_LABEL, FIT_MAX, fitLevel } from "../model/fit";
import type { StorySummaryState } from "../model/use-story-summary";
import { FitMeter } from "./FitMeter";

/**
 * Картка змісту — поверх сторінки, біля новини.
 *
 * Згори оцінка під канал: заради неї картку часто й відкривають — «брати чи
 * ні». Далі суть одним реченням і кілька фактів. Знизу — звідки текст і чим
 * складено: людина має бачити, що саме прочитала модель, і могти відкрити те
 * саме.
 *
 * Модель змісту міняється тут же, у самій картці: вона лежить поверх
 * сторінки, тож вибір не займає в ній місця.
 */
export function SummaryCard({
  state,
  saving,
  saveError,
  onPick,
}: {
  state: StorySummaryState;
  saving: boolean;
  saveError: unknown;
  onPick: (choice: ProfileChoice) => void;
}) {
  if (state.view === "model") {
    return (
      <ModelView
        busy={saving}
        error={saveError}
        onBack={() => state.setView("summary")}
        onPick={onPick}
      />
    );
  }

  const { summary, busy, error } = state;

  return (
    <>
      <FitSection state={state} />

      {summary ? (
        <div className="grid gap-1.5">
          <p className="text-sm leading-snug font-medium">{summary.gist}</p>
          {summary.points.length > 0 && (
            <ul className="marker:text-muted-foreground grid list-disc gap-1 pl-4 text-[13px] leading-snug">
              {summary.points.map((point, i) => (
                <li key={i}>{point}</li>
              ))}
            </ul>
          )}
        </div>
      ) : busy ? (
        <div className="grid gap-2" aria-hidden>
          <Skeleton className="h-4 w-11/12" />
          <Skeleton className="h-4 w-3/4" />
          <Skeleton className="mt-1 h-3 w-10/12" />
          <Skeleton className="h-3 w-9/12" />
          <Skeleton className="h-3 w-8/12" />
        </div>
      ) : null}

      {busy && <Progress state={state} />}

      {/* Помилка лежить, доки наступна спроба не вдасться, — тому з часом:
          видно, чи це щойно, чи ще вчора. */}
      {error && !busy && (
        <div className="grid gap-1">
          <p className="text-destructive text-xs leading-snug break-words whitespace-pre-wrap">
            {error.message}
          </p>
          <div className="flex items-center gap-2">
            {error.at > 0 && <span className="text-muted-foreground text-xs">{fmt.stamp(error.at)}</span>}
            <Button variant="ghost" size="sm" className="h-6 px-1.5 text-xs" onClick={state.retry}>
              ще раз
            </Button>
          </div>
        </div>
      )}

      {summary && <Footer state={state} />}
    </>
  );
}

/** Рядок «скільки вже триває» — складання йде секунди, і їх видно. */
function Progress({ state }: { state: StorySummaryState }) {
  const now = useNow(true, 1000);
  const seconds = state.startedAt ? Math.max(0, Math.round((now - state.startedAt) / 1000)) : 0;
  const what = !state.summary
    ? "читаю статтю й складаю зміст"
    : state.fit
      ? "складаю заново"
      : "оцінюю під канал";
  return (
    <Note className="flex items-center gap-1.5 text-xs">
      <LoaderIcon className="size-3 animate-spin" />
      {what} · {seconds} с
    </Note>
  );
}

/** Оцінка під канал: число, шкала, підпис і коротко — чому. */
function FitSection({ state }: { state: StorySummaryState }) {
  const { fit, fitNote, busy, summary } = state;

  if (fit) return <FitRow fit={fit} />;

  // Зміст уже є, оцінка ще складається — місце під неї тримаємо, щоб картка не стрибала.
  if (busy && summary) {
    return (
      <div className="grid gap-1.5" aria-hidden>
        <Skeleton className="h-5 w-40" />
        <Skeleton className="h-3 w-56" />
      </div>
    );
  }

  if (!fitNote) return null;
  return (
    <p className="text-muted-foreground flex items-center gap-1 text-xs">
      {fitNote}
      <InfoTip>
        Оцінка під канал рахується з ніші каналу й назв його відео. Ніша задається в налаштуваннях,
        у картці каналу.
      </InfoTip>
    </p>
  );
}

function FitRow({ fit }: { fit: StoryFit }) {
  const level = fitLevel(fit.score);
  return (
    <div className="grid gap-1">
      <div className="flex flex-wrap items-center gap-x-2 gap-y-1">
        <span className="font-mono text-lg leading-none font-semibold tabular-nums">
          {fit.score}
          <span className="text-muted-foreground text-xs font-normal">/{FIT_MAX}</span>
        </span>
        <FitMeter score={fit.score} />
        <span className="text-xs">{FIT_LABEL[level]}</span>
        <InfoTip>
          <p>Наскільки новина пасує тематиці каналу, чия це стрічка.</p>
          <ul>
            <li>
              <b className="font-medium">10</b> — рівно тема каналу: хоч зараз у відео;
            </li>
            <li>
              <b className="font-medium">7</b> — близько: пасує з очевидним кутом;
            </li>
            <li>
              <b className="font-medium">4</b> — поруч: аудиторії може бути цікаво, але це натяжка;
            </li>
            <li>
              <b className="font-medium">0</b> — не про те.
            </li>
          </ul>
          <p>
            Мірило — ніша з налаштувань каналу й назви його відео. У кожного каналу оцінка своя; ніша
            змінилась — оцінка складеться наново.
          </p>
        </InfoTip>
      </div>
      {fit.why && <p className="text-muted-foreground text-xs leading-snug">{fit.why}</p>}
    </div>
  );
}

const hostOf = (url: string) => {
  try {
    return new URL(url).hostname.replace(/^www\./, "");
  } catch {
    return url;
  }
};

/** Звідки, чим і «заново» — дрібно, під змістом. */
function Footer({ state }: { state: StorySummaryState }) {
  const summary = state.summary!;
  const { data: current } = useSummaryModel();
  // Заново складе вже нинішня модель — якщо вона інша, це видно на кнопці.
  const other = current && current.model !== summary.model ? current.title : null;

  return (
    <div className="text-muted-foreground flex items-center gap-2 border-t pt-2 text-xs">
      <a
        href={summary.sourceUrl}
        target="_blank"
        rel="noreferrer"
        className="hover:text-foreground inline-flex min-w-0 items-center gap-1 hover:underline"
        title="що саме прочитала модель"
      >
        <span className="truncate">
          {summary.basis === "discussion" ? "з обговорення" : hostOf(summary.sourceUrl)}
        </span>
        <ExternalLinkIcon className="size-3 shrink-0" />
      </a>

      <button
        type="button"
        className="hover:text-foreground inline-flex shrink-0 items-center gap-0.5"
        title="модель змісту — змінити"
        onClick={() => state.setView("model")}
      >
        {summary.modelTitle}
        <ChevronDownIcon className="size-3" />
      </button>

      <button
        type="button"
        className={cn(
          "hover:text-foreground ml-auto inline-flex shrink-0 items-center gap-1 disabled:opacity-50",
          other && "text-primary",
        )}
        title={other ? `скласти заново моделлю ${other}` : "скласти заново"}
        disabled={state.busy}
        onClick={state.redo}
      >
        <RefreshCwIcon className="size-3" />
        {other ? `заново · ${other}` : "заново"}
      </button>
    </div>
  );
}

/** Вибір моделі змісту — у самій картці, замість змісту, доки його не закрили. */
function ModelView({
  busy,
  error,
  onBack,
  onPick,
}: {
  busy: boolean;
  error: unknown;
  onBack: () => void;
  onPick: (choice: ProfileChoice) => void;
}) {
  const { data: current } = useSummaryModel();
  const { data: catalog } = useDefaults();

  return (
    <>
      <div className="flex items-center gap-1">
        <Button variant="ghost" size="sm" className="-ml-2 h-7 px-2" onClick={onBack}>
          <ArrowLeftIcon />
          назад
        </Button>
        <span className="text-sm font-medium">Модель змісту</span>
        <InfoTip>
          <p>
            Нею складаються зміст і оцінка під канал. Інструментів у неї немає — лише текст статті;
            міркування вимкнені, бо на п'яти рядках вони дають лише хвилину очікування.
          </p>
          <p>Той самий вибір — у налаштуваннях. Готові змісти лишаються; «заново» складе новою.</p>
        </InfoTip>
      </div>

      {current && catalog ? (
        <ModelPicker
          value={{ provider: current.provider, model: current.model, effort: null }}
          ability="text"
          models={catalog.models}
          providers={catalog.providers}
          efforts={catalog.efforts}
          pricedAt={catalog.pricedAt}
          disabled={busy}
          withEffort={false}
          onChange={(next) => onPick(next)}
        />
      ) : (
        <Note className="text-xs">читаю каталог моделей…</Note>
      )}

      <ErrorNote error={error} />
    </>
  );
}
