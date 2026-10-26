"use client";

import { useState } from "react";
import {
  CheckIcon,
  FileTextIcon,
  LoaderIcon,
  RefreshCwIcon,
  SendHorizontalIcon,
  Undo2Icon,
  WandSparklesIcon,
  XIcon,
} from "lucide-react";
import { CHARS_PER_SEC } from "@ycb/contracts";
import type { TitleIdeasBasis } from "@/shared/api";
import { cn, fmt, useNow } from "@/shared/lib";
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
  Textarea,
} from "@/shared/ui";
import { PaidConfirm } from "@/entities/profile";
import { useDraft } from "../model/draft-store";
import { useFullRefs } from "../model/full-refs";
import { useTitleIdeas, type TitleIdeasState } from "../model/use-title-ideas";
import { TitleCheckButton, tone } from "./TitleCheck";

/** Після стількох знаків YouTube обрізає назву в пошуку й у рекомендаціях. */
const VISIBLE = 70;

/** Більше поле «Тривалість» не приймає. */
const MINUTES_MAX = 60;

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
                  назві лише те, що там справді є, і каже, скільки в них тексту й чи вистачить його на
                  задану тривалість без води (1–10). Немає нічого — гачковіші варіанти вашої назви. У
                  ручному режимі — з тексту озвучки.
                </p>
                <p>
                  До кожної назви — кут: про що відео і як воно виконує обіцянку назви, під «Тривалість»
                  з форми. Вибрали назву — кут лягає в «Опис», і сценарій пишеться саме під неї.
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

      {shown?.result.basis === "refs" && <Material ideas={ideas} />}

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
          <Button variant="ghost" size="sm" className="h-6 px-1.5 text-xs" onClick={ideas.retry}>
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

      {shown && <Fix ideas={ideas} />}

      {shown && <Footer ideas={ideas} />}
    </>
  );
}

/** Правка словами: «коротші», «третя добра, решта без питань» — і новий список за нею. */
function Fix({ ideas }: { ideas: TitleIdeasState }) {
  const [note, setNote] = useState("");
  const submit = () => {
    const text = note.trim();
    if (!text) return;
    ideas.fix(text);
    setNote("");
  };

  return (
    <div className="grid gap-1.5">
      {ideas.notes.length > 0 && (
        <div className="flex flex-wrap items-center gap-1 text-xs">
          <span className="text-muted-foreground">правки:</span>
          {ideas.notes.map((n, i) => (
            <span key={i} className="bg-muted max-w-56 truncate rounded px-1.5 py-0.5" title={n}>
              {n}
            </span>
          ))}
          <button
            type="button"
            className="text-muted-foreground hover:text-foreground inline-flex items-center gap-0.5"
            title="наступні списки — без цих правок"
            onClick={ideas.clearNotes}
          >
            <XIcon className="size-3" />
            скинути
          </button>
        </div>
      )}
      <form
        className="flex items-start gap-1.5"
        onSubmit={(e) => {
          e.preventDefault();
          submit();
        }}
      >
        <Textarea
          value={note}
          rows={1}
          onChange={(e) => setNote(e.target.value)}
          onKeyDown={(e) => {
            if (e.key === "Enter" && !e.shiftKey) {
              e.preventDefault();
              submit();
            }
          }}
          aria-label="що змінити в назвах"
          placeholder="що змінити: коротші, з цифрою, без питань…"
          className="max-h-32 min-h-8 py-1.5 text-xs"
        />
        <Button type="submit" variant="outline" size="sm" className="h-8 shrink-0 px-2 text-xs" disabled={!note.trim()}>
          <SendHorizontalIcon className="size-3" />
          переробити
        </Button>
        <InfoTip>
          <p>
            Модель бачить показаний список і всі ваші правки до нього: «коротші», «більше цифр», «третя добра — ще
            п&apos;ять у її дусі», «кути про особистий тест». Правки накопичуються й діють і на «ще 10», доки їх не
            скинути.
          </p>
          <p>Англійська, чесність до матеріалу й межа в 100 знаків лишаються за будь-якої правки.</p>
        </InfoTip>
      </form>
    </div>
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
        <p>
          «Ще 10» складає нові й не повторює вже запропонованих. Не влаштовують — напишіть під списком, що змінити.
          «Повернути свою» ставить назад і назву, і опис.
        </p>
      </InfoTip>
      {result && !ideas.busy && (
        <Button
          variant="ghost"
          size="sm"
          className="ml-auto h-6 shrink-0 px-1.5 text-xs"
          onClick={ideas.more}
        >
          <RefreshCwIcon className="size-3" />
          ще 10
        </Button>
      )}
    </div>
  );
}

/** Скільки тексту дали референси — і чи вистачить його на задану тривалість без води. */
function Material({ ideas }: { ideas: TitleIdeasState }) {
  const made = ideas.made!;
  const { refChars, fill } = made.result;
  const minutes = Math.max(1, Math.round(made.targetSec / 60));
  // Список свіжий — отже, складений із тією ж галочкою, що стоїть зараз.
  const full = useFullRefs((s) => s.full);
  const patch = useDraft((s) => s.patch);
  const advised = fill?.minutes ?? null;

  return (
    <div className="flex flex-wrap items-center gap-x-1.5 gap-y-0.5 text-xs">
      <FileTextIcon className="text-muted-foreground size-3 shrink-0" />
      <span className="text-muted-foreground tabular-nums">
        {fmt.whole(refChars)} симв.{full && " цілком"}
      </span>
      {fill && (
        <>
          <span className="text-muted-foreground">· без води на {minutes} хв:</span>
          <span className={cn("font-semibold tabular-nums", tone(fill.score))}>{fill.score}/10</span>
        </>
      )}
      {advised !== null && (
        <>
          <span className="text-muted-foreground">· рекомендовано</span>
          {advised === minutes ? (
            <span className="tabular-nums">{advised} хв</span>
          ) : (
            <button
              type="button"
              className="text-primary tabular-nums underline-offset-2 hover:underline"
              title="поставити в «Тривалість»"
              onClick={() => patch({ minutes: Math.min(MINUTES_MAX, advised) })}
            >
              {advised} хв
            </button>
          )}
        </>
      )}
      <InfoTip>
        {fill?.why && <p>{fill.why}</p>}
        {advised !== null && (
          <p>
            Рекомендовано — на скільки хвилин озвучки референсів вистачає без води, хоч би яку тривалість задали.
            Клік ставить її в «Тривалість»; назви тоді складуться під неї заново.
          </p>
        )}
        <p>
          Символи — увесь текст, який сервер дістав із прочитаних референсів: сторінки цілком, з відео YouTube —
          субтитри й опис. На {minutes} хв озвучки йде ≈{fmt.whole(made.targetSec * CHARS_PER_SEC)} символів, а щоб без
          води, фактів у референсах має бути з запасом.
        </p>
        <p>
          {full
            ? "Модель бачила статті цілком — до 120 000 символів кожну."
            : "Модель бачила уривки: довгу статтю — початок. «Читати цілком» біля «Референсів» покаже їй усе."}
        </p>
        <p>
          Оцінка — від моделі, що складала назви: чи вистачить у референсах фактів на всю тривалість без води. 10 —
          з запасом; 8 — впритул; 6 — на дві третини, решта була б водою; 4 — лише на коротке відео; 2 — майже
          нічого, сценарій писався б з пам'яті.
        </p>
      </InfoTip>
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
