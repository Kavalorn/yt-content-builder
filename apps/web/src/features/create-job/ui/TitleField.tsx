"use client";

import { CheckIcon, LoaderIcon, RefreshCwIcon, Undo2Icon, WandSparklesIcon } from "lucide-react";
import type { TitleIdeasBasis } from "@/shared/api";
import { cn, useNow } from "@/shared/lib";
import {
  Button,
  Field,
  InfoTip,
  Input,
  Note,
  Popover,
  PopoverAnchor,
  PopoverContent,
  PopoverTrigger,
  Skeleton,
} from "@/shared/ui";
import { PaidConfirm } from "@/entities/profile";
import { useDraft } from "../model/draft-store";
import { useTitleIdeas, type TitleIdeasState } from "../model/use-title-ideas";
import { TitleCheckButton } from "./TitleCheck";

/** Після стількох знаків YouTube обрізає назву в пошуку й у рекомендаціях. */
const VISIBLE = 70;

const TRIGGER: Record<TitleIdeasBasis, string> = {
  research: "назви з дослідження",
  refs: "назви з референсів",
  script: "назви з тексту",
  title: "гачковіші назви",
};

/**
 * Поле «Назва» — з кнопкою, що пропонує ще десять.
 *
 * Список виїжджає поверх форми під полем і нічого не розсуває: форма довга, і
 * десять рядків посеред неї зсували б усе, що нижче. Під кожною назвою — її
 * кут. Клік кладе назву в поле, а кут в «Опис» і закриває список; своє не
 * губиться — до нього є «повернути».
 */
export function TitleField() {
  const draft = useDraft();
  const ideas = useTitleIdeas();

  return (
    <Popover open={ideas.open} onOpenChange={ideas.setOpen}>
      <PopoverAnchor asChild>
        <div>
          <Field
            label="Назва"
            info={
              <>
                <p>
                  Кнопка праворуч пропонує 10 назв. Є дослідження — з нього: кожна назва бере з звіту
                  одну історію. Є референси — з них: сервер читає сторінки й відео, а модель обіцяє в
                  назві лише те, що там справді є. Немає нічого — гачковіші варіанти вашої назви. У
                  ручному режимі — з тексту озвучки.
                </p>
                <p>
                  До кожної назви — кут: про що відео і як воно виконує обіцянку назви. Вибрали назву —
                  кут лягає в «Опис», і сценарій пишеться саме під неї.
                </p>
                <p>
                  Назви — завжди англійською, хоч би якою мовою були робоча назва, опис чи звіт. Голос
                  модель бере з назв вашого каналу, а приклади гачків — з відео ніші, що набрали в рази
                  більше за звичне. Модель — та, що нижче в «Моделях» стоїть на «Опис
                  для YouTube».
                </p>
                <p>
                  «Оцінити» ставить назві з кутом бал від 1 до 10: чи напишеться з того ж матеріалу
                  змістовний сценарій, що дасть рівно обіцяне. Оцінка стоїть на кнопці, доки назва, кут і
                  матеріал ті самі.
                </p>
              </>
            }
            meta={
              <span className="flex items-center gap-1">
                <TitleCheckButton />
                <Trigger ideas={ideas} />
              </span>
            }
          >
            <Input
              value={draft.title}
              onChange={(e) => draft.patch({ title: e.target.value })}
              placeholder="Best local TTS for storytelling"
            />
          </Field>
        </div>
      </PopoverAnchor>

      <PopoverContent
        side="bottom"
        align="end"
        sideOffset={6}
        aria-label="назви для відео"
        onOpenAutoFocus={(e) => e.preventDefault()}
        className="data-[side=bottom]:slide-in-from-top-2 grid max-h-[min(75vh,38rem)] w-[min(92vw,34rem)] content-start gap-3 overflow-y-auto p-3"
      >
        <IdeasCard ideas={ideas} />
      </PopoverContent>

      <PaidConfirm model={ideas.ask} onCancel={ideas.cancel} onConfirm={ideas.confirm} />
    </Popover>
  );
}

function Trigger({ ideas }: { ideas: TitleIdeasState }) {
  const hint = ideas.basis ? undefined : "напишіть назву, додайте дослідження чи референси";
  return (
    <PopoverTrigger asChild>
      <Button
        variant="ghost"
        size="sm"
        className={cn("text-primary -my-1 h-6 gap-1 px-1.5 text-xs", ideas.open && "bg-accent")}
        disabled={!ideas.basis}
        title={hint}
      >
        {ideas.busy ? <LoaderIcon className="size-3 animate-spin" /> : <WandSparklesIcon className="size-3" />}
        {TRIGGER[ideas.basis ?? "title"]}
      </Button>
    </PopoverTrigger>
  );
}

const hostOf = (url: string) => {
  try {
    return new URL(url).hostname.replace(/^www\./, "");
  } catch {
    return url;
  }
};

function IdeasCard({ ideas }: { ideas: TitleIdeasState }) {
  const draft = useDraft();
  const { made, fresh, busy, error } = ideas;
  const shown = fresh && !busy ? made : null;

  return (
    <>
      <Header ideas={ideas} />

      {busy && <Rows />}

      {shown && (
        <ol className="-mx-1 grid gap-0.5">
          {shown.result.ideas.map((idea) => {
            const current = idea.title === draft.title;
            return (
              <li key={idea.title}>
                <button
                  type="button"
                  onClick={() => ideas.pick(idea)}
                  className={cn(
                    "hover:bg-accent flex w-full items-start gap-2 rounded-md px-2 py-1.5 text-left transition-colors",
                    current && "bg-accent/60",
                  )}
                >
                  <span className="grid min-w-0 flex-1 gap-0.5">
                    <span data-slot="idea-title" className="text-sm leading-snug">
                      {idea.title}
                    </span>
                    {ideas.angles && idea.angle && (
                      <span data-slot="idea-angle" className="text-muted-foreground line-clamp-3 text-xs leading-snug">
                        {idea.angle}
                      </span>
                    )}
                  </span>
                  {current && <CheckIcon className="text-primary mt-0.5 size-3.5 shrink-0" />}
                  <span
                    className={cn(
                      "text-muted-foreground mt-0.5 font-mono text-[11px] tabular-nums",
                      idea.title.length > VISIBLE && "text-warning",
                    )}
                  >
                    {idea.title.length}
                  </span>
                </button>
              </li>
            );
          })}
        </ol>
      )}

      {error && !busy && (
        <div className="flex flex-wrap items-center gap-x-2 gap-y-1">
          <span className="text-destructive text-xs">{error.message}</span>
          <Button variant="ghost" size="sm" className="h-6 px-1.5 text-xs" onClick={() => ideas.run()}>
            ще раз
          </Button>
        </div>
      )}

      {!shown && !busy && !error && (
        <Button variant="outline" size="sm" className="justify-self-start" onClick={() => ideas.run()}>
          <WandSparklesIcon />
          скласти
        </Button>
      )}

      {shown && <Footer ideas={ideas} />}
    </>
  );
}

/** Звідки назви — і «ще 10». */
function Header({ ideas }: { ideas: TitleIdeasState }) {
  const now = useNow(ideas.busy, 1000);
  const result = ideas.fresh ? ideas.made?.result : null;

  let what: string;
  if (ideas.busy) {
    const seconds = ideas.startedAt ? Math.max(0, Math.round((now - ideas.startedAt) / 1000)) : 0;
    const doing =
      ideas.basis === "research"
        ? "читаю дослідження й складаю назви"
        : ideas.basis === "refs"
          ? "читаю референси й складаю назви"
          : "складаю назви";
    what = `${doing} · ${seconds} с`;
  } else if (result) {
    const read = result.refs.filter((r) => r.read).length;
    const count = result.refs.length ? `прочитано ${read} з ${result.refs.length}` : "";
    what =
      result.basis === "research"
        ? count
          ? `з дослідження · референсів ${count}`
          : "з дослідження"
        : result.basis === "refs"
          ? count
            ? `з референсів · ${count}`
            : "з референсів"
          : result.basis === "script"
            ? "з тексту озвучки"
            : result.refs.length
              ? "референси не прочитались — варіанти вашої назви"
              : "гачковіші варіанти вашої назви";
  } else {
    what = "назви для відео";
  }

  return (
    <div className="flex items-center gap-1.5">
      {ideas.busy && <LoaderIcon className="text-muted-foreground size-3 animate-spin" />}
      <span className="text-muted-foreground min-w-0 truncate text-xs">{what}</span>
      <InfoTip>
        <p>
          Клік по назві — вона в поле, а її кут — в «Опис»: з опису модель пише сценарій. Число — довжина
          назви: після {VISIBLE} знаків YouTube обрізає її в пошуку.
        </p>
        <p>«Ще 10» складає нові й не повторює вже запропонованих. «Повернути свою» ставить назад і назву, і опис.</p>
      </InfoTip>
      {result && !ideas.busy && (
        <Button
          variant="ghost"
          size="sm"
          className="ml-auto h-6 shrink-0 px-1.5 text-xs"
          onClick={() => ideas.run(true)}
        >
          <RefreshCwIcon className="size-3" />
          ще 10
        </Button>
      )}
    </div>
  );
}

/** Заготовка списку, поки модель пише: картка не стрибає, коли він з'явиться. */
function Rows() {
  const widths = ["w-11/12", "w-3/4", "w-10/12", "w-2/3", "w-9/12", "w-10/12", "w-3/5", "w-11/12", "w-4/5", "w-2/3"];
  return (
    <div className="grid gap-2.5 py-1" aria-hidden>
      {widths.map((w, i) => (
        <Skeleton key={i} className={cn("h-4", w)} />
      ))}
    </div>
  );
}

/** Непрочитане, повернення до своєї назви і чим складено — дрібно, знизу. */
function Footer({ ideas }: { ideas: TitleIdeasState }) {
  const draft = useDraft();
  const made = ideas.made!;
  const failed = made.result.refs.filter((r) => !r.read);
  const own = made.title.trim();
  // Повертати є до чого — і щось уже змінилось: назва або (не в ручному режимі) опис.
  const changed =
    made.title !== draft.title || (ideas.angles && made.description !== draft.description.trim());
  const back = (own || made.description) && changed;

  return (
    <div className="text-muted-foreground grid gap-1.5 border-t pt-2 text-xs">
      {failed.map((ref) => (
        <Note key={ref.url} className="text-xs" title={ref.url}>
          <span className="text-warning">не прочитано</span> {hostOf(ref.url)}
          {ref.why && ` — ${ref.why}`}
        </Note>
      ))}

      <div className="flex items-center gap-2">
        {back && (
          <button
            type="button"
            className="hover:text-foreground inline-flex min-w-0 items-center gap-1"
            title={[own, made.description].filter(Boolean).join("\n\n")}
            onClick={ideas.restore}
          >
            <Undo2Icon className="size-3 shrink-0" />
            <span className="truncate">повернути свою</span>
          </button>
        )}
        <span className="ml-auto shrink-0" title="модель «Опису для YouTube» у формі">
          {made.result.modelTitle} · {Math.max(1, Math.round(made.result.durationMs / 1000))} с
        </span>
      </div>
    </div>
  );
}
