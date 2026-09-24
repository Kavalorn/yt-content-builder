"use client";

import { useRef, useState } from "react";
import { ChevronsUpDownIcon, PencilIcon, PlusIcon, SaveIcon } from "lucide-react";
import type { ModelInfo, ProfilePreset, ProfilesPayload } from "@/shared/api";
import { cn } from "@/shared/lib";
import {
  buttonVariants,
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuRadioGroup,
  DropdownMenuRadioItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
  InfoTip,
} from "@/shared/ui";
import { PaidConfirm } from "./PaidConfirm";
import type { Notice } from "../model/use-preset-actions";
import {
  breakdownOf,
  paidIn,
  standingOf,
  stepsOf,
  summaryOf,
  unfitOf,
  type Choices,
  type Standing,
} from "../model/presets";

/**
 * Набір моделей — один рядок над вибором.
 *
 * Раніше наборів було три місця: ряд кнопок над вибором, окрема сторінка зі
 * списком і вікно правки з власною копією чотирьох вибирачів. Тепер набір — це
 * рядок того ж вибору: «Набір: Опус усюди». Усе інше — в його меню: обрати,
 * змінити, завести новий, записати поточні зміни в набір.
 *
 * Поруч із назвою — тиха відповідь на «на чому зараз?»: «змінено: мініатюра»,
 * ⓘ з підписом набору, або нічого. Саме тиха, без кнопок: відео, у якому одну
 * модель поміняли свідомо, інакше назавжди носило б на собі прохання «зберегти».
 * Кому це потрібно — меню за один клік.
 */
export function PresetLine({
  payload,
  value,
  disabled,
  notice,
  onApply,
  onEdit,
  onRewrite,
}: {
  payload: ProfilesPayload;
  value: Choices;
  disabled?: boolean;
  /** Що щойно сталось із наборами — з «Скасувати», поки не пізно. */
  notice: Notice | null;
  onApply: (choices: Choices, confirmedPaid: boolean) => void;
  /** Відкрити правку: набору або, з `null`, нового — з поточного вибору. */
  onEdit: (preset: ProfilePreset | null) => void;
  /** Записати поточний вибір у набір, від якого він відійшов. */
  onRewrite: (preset: ProfilePreset) => void;
}) {
  const [open, setOpen] = useState(false);
  const [ask, setAsk] = useState<{ preset: ProfilePreset; model: ModelInfo } | null>(null);
  // Закрите меню повертає фокус на кнопку. Коли з нього пішли в правку, фокус
  // чекає поле назви — а кнопки на місці вже немає.
  const leaving = useRef(false);

  const standing = standingOf(payload.presets, value);
  const current = standing.kind === "own" ? null : standing.preset;

  const apply = (preset: ProfilePreset, confirmed: boolean) => {
    const paid = paidIn(preset, payload);
    if (paid.length > 0 && !confirmed) {
      setAsk({ preset, model: paid[0]! });
      return;
    }
    onApply(preset.profiles, confirmed);
  };

  const edit = (preset: ProfilePreset | null) => {
    leaving.current = true;
    setOpen(false);
    onEdit(preset);
  };

  return (
    <div className="flex flex-wrap items-center gap-x-2 gap-y-1">
      <span className="w-28 shrink-0 text-sm">Набір</span>

      <DropdownMenu open={open} onOpenChange={setOpen}>
        <DropdownMenuTrigger
          disabled={disabled}
          aria-label={`Набір моделей: ${current?.label ?? "свій вибір"}`}
          className={cn(
            buttonVariants({ variant: "outline", size: "sm" }),
            "data-[state=open]:bg-accent max-w-64 font-normal",
          )}
        >
          <span className={cn("truncate", !current && "text-muted-foreground")}>
            {current?.label ?? "Свій вибір"}
          </span>
          {standing.kind === "near" && (
            <span className="bg-warning size-1.5 shrink-0 rounded-full" aria-hidden />
          )}
          <ChevronsUpDownIcon className="size-3.5 opacity-60" />
        </DropdownMenuTrigger>

        <DropdownMenuContent
          align="start"
          className="w-92 max-w-[calc(100vw-2rem)]"
          onCloseAutoFocus={(event) => {
            if (!leaving.current) return;
            leaving.current = false;
            event.preventDefault();
          }}
        >
          <DropdownMenuLabel>Набори моделей — чотири кроки одним натисканням</DropdownMenuLabel>

          {payload.presets.length === 0 && (
            <p className="text-muted-foreground px-2 pb-2 text-xs">
              Наборів ще немає — заведіть перший із поточного вибору.
            </p>
          )}

          <DropdownMenuRadioGroup
            value={standing.kind === "exact" ? standing.preset.id : ""}
            onValueChange={(id) => {
              const preset = payload.presets.find((p) => p.id === id);
              if (!preset || unfitOf(preset, payload)) return;
              // Той самий набір удруге — не запит: вибір і так на ньому.
              if (standing.kind === "exact" && standing.preset.id === id) return;
              apply(preset, false);
            }}
          >
            {payload.presets.map((preset) => (
              <PresetItem
                key={preset.id}
                preset={preset}
                payload={payload}
                standing={standing}
                onEdit={() => edit(preset)}
              />
            ))}
          </DropdownMenuRadioGroup>

          <DropdownMenuSeparator />

          {standing.kind === "near" && (
            <DropdownMenuItem onSelect={() => onRewrite(standing.preset)}>
              <SaveIcon />
              <span className="min-w-0 truncate">Записати зміни в «{standing.preset.label}»</span>
            </DropdownMenuItem>
          )}
          <DropdownMenuItem onSelect={() => edit(null)}>
            <PlusIcon />
            {standing.kind === "exact" ? "Новий набір…" : "Зберегти цей вибір як набір…"}
          </DropdownMenuItem>
        </DropdownMenuContent>
      </DropdownMenu>

      <Hint payload={payload} standing={standing} notice={notice} />

      <PaidConfirm
        model={ask?.model ?? null}
        onCancel={() => setAsk(null)}
        onConfirm={() => {
          if (ask) apply(ask.preset, true);
          setAsk(null);
        }}
      />
    </div>
  );
}

/**
 * Набір у меню: назва, під нею — чим він є, праворуч — олівець.
 *
 * Другий рядок — підпис набору, а в набору без підпису — що в ньому, стисло.
 * Набір, який тут не застосувати, лишається в списку з причиною: мовчки його
 * сховати означало б лишити людину з питанням «а де ж він». Змінити його
 * можна й тоді — часто саме це й треба, щоб він знову став придатним.
 *
 * Олівець з'являється на підсвіченому рядку; з клавіатури той самий перехід —
 * F2, як перейменування будь-де.
 */
function PresetItem({
  preset,
  payload,
  standing,
  onEdit,
}: {
  preset: ProfilePreset;
  payload: ProfilesPayload;
  standing: Standing;
  onEdit: () => void;
}) {
  const why = unfitOf(preset, payload);
  const near = standing.kind === "near" && standing.preset.id === preset.id;
  const line =
    why ??
    (near
      ? `зараз змінено: ${stepsOf(standing.diff, payload)}`
      : preset.note || summaryOf(preset, payload));

  return (
    <DropdownMenuRadioItem
      value={preset.id}
      title={breakdownOf(preset, payload)}
      aria-disabled={why ? true : undefined}
      aria-keyshortcuts="F2"
      className="group py-1.5 pr-16"
      onSelect={(event) => {
        if (why) event.preventDefault();
      }}
      onKeyDown={(event) => {
        if (event.key !== "F2") return;
        event.preventDefault();
        onEdit();
      }}
    >
      <span className="grid min-w-0 flex-1">
        <span className={cn("truncate", why && "text-muted-foreground")}>{preset.label}</span>
        <span className={cn("truncate text-xs", why ? "text-warning" : "text-muted-foreground")}>
          {line}
        </span>
      </span>

      {near && (
        <span className="bg-warning absolute right-3 size-1.5 rounded-full" aria-hidden />
      )}

      {/* Кнопка всередині пункту меню: її натискання не має обирати сам набір,
          тож подія далі за неї не йде. */}
      <button
        type="button"
        tabIndex={-1}
        aria-label={`Змінити набір «${preset.label}»`}
        title="Змінити набір · F2"
        className="text-muted-foreground hover:text-foreground hover:bg-background/60 absolute right-7 rounded-sm p-1 opacity-0 transition-opacity group-data-highlighted:opacity-100"
        onPointerDown={(event) => {
          event.preventDefault();
          event.stopPropagation();
        }}
        onPointerUp={(event) => event.stopPropagation()}
        onClick={(event) => {
          event.preventDefault();
          event.stopPropagation();
          onEdit();
        }}
      >
        <PencilIcon className="size-3.5" />
      </button>
    </DropdownMenuRadioItem>
  );
}

/**
 * Тихий рядок поруч із набором: що щойно сталось, або чим вибір є зараз.
 *
 * Обрізається `line-clamp`, а не `truncate`: рядок без переносу вимагає під
 * себе всю свою довжину, коли колонка рахує ширину, — і довгий перелік змін
 * розсував би на телефоні всю сторінку налаштувань.
 */
function Hint({
  payload,
  standing,
  notice,
}: {
  payload: ProfilesPayload;
  standing: Standing;
  notice: Notice | null;
}) {
  if (notice) {
    return (
      <span role="status" className="flex min-w-0 flex-1 items-center gap-2 text-xs">
        <span className="line-clamp-1">{notice.text}</span>
        {notice.undo && (
          <button
            type="button"
            className="text-primary shrink-0 font-medium hover:underline"
            onClick={notice.undo}
          >
            Скасувати
          </button>
        )}
      </span>
    );
  }

  // Підпис набору — це опис, а не стан, тож він за ⓘ. Видно лише те, що
  // змінилось відносно набору.
  if (standing.kind === "exact") {
    return standing.preset.note ? (
      <InfoTip label="Про набір">{standing.preset.note}</InfoTip>
    ) : null;
  }
  if (standing.kind !== "near") return null;

  const text = `змінено: ${stepsOf(standing.diff, payload)}`;

  return (
    <span className="text-muted-foreground line-clamp-1 min-w-0 flex-1 text-xs" title={text}>
      {text}
    </span>
  );
}
