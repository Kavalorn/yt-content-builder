"use client";

import type { ReactNode } from "react";
import { CheckIcon, GaugeIcon, LoaderIcon, RefreshCwIcon, TriangleAlertIcon } from "lucide-react";
import type { TitleCheck as Check, TitleIdeasBasis } from "@/shared/api";
import { cn, useNow } from "@/shared/lib";
import { Button, InfoTip, Popover, PopoverContent, PopoverTrigger, Skeleton } from "@/shared/ui";
import { PaidConfirm } from "@/entities/profile";
import { useTitleCheck, type TitleCheckState } from "../model/use-title-check";

/** Колір оцінки: витягне, ризиковано, не витягне. */
export const tone = (score: number) => (score >= 8 ? "text-primary" : score >= 5 ? "text-warning" : "text-destructive");

const BASIS: Record<TitleIdeasBasis, string> = {
  research: "з дослідження",
  refs: "з референсів",
  script: "з тексту озвучки",
  title: "без матеріалу",
};

/**
 * Оцінка назви з кутом за шкалою 1–10 — кнопкою поруч із «10 назв».
 *
 * Питання одне: чи напишеться з того, що є у формі, змістовний сценарій, який
 * дасть рівно те, що обіцяють назва й кут. Оцінка видна на самій кнопці, доки
 * назва, кут і матеріал ті самі; картка з поясненням виїжджає поверх форми й
 * нічого не розсуває.
 */
export function TitleCheckButton() {
  const check = useTitleCheck();
  const shown = check.fresh && !check.busy ? check.checked?.result : null;

  return (
    <Popover open={check.open} onOpenChange={check.setOpen}>
      <PopoverTrigger asChild>
        <Button
          variant="ghost"
          size="sm"
          className={cn("-my-1 h-6 gap-1 px-1.5 text-xs", shown ? tone(shown.score) : "text-primary", check.open && "bg-accent")}
          disabled={!check.ready}
          title={check.ready ? "чи витягне матеріал цю назву з кутом" : "спершу назва"}
        >
          {check.busy ? <LoaderIcon className="size-3 animate-spin" /> : <GaugeIcon className="size-3" />}
          {shown ? `${shown.score}/10` : "оцінити"}
        </Button>
      </PopoverTrigger>

      <PopoverContent
        side="bottom"
        align="end"
        sideOffset={6}
        aria-label="оцінка назви"
        onOpenAutoFocus={(e) => e.preventDefault()}
        className="data-[side=bottom]:slide-in-from-top-2 grid max-h-[min(75vh,38rem)] w-[min(92vw,30rem)] content-start gap-3 overflow-y-auto p-3"
      >
        <CheckCard check={check} />
      </PopoverContent>

      <PaidConfirm model={check.ask} onCancel={check.cancel} onConfirm={check.confirm} />
    </Popover>
  );
}

function CheckCard({ check }: { check: TitleCheckState }) {
  const now = useNow(check.busy, 1000);
  const result = check.checked?.result ?? null;
  const seconds = check.startedAt ? Math.max(0, Math.round((now - check.startedAt) / 1000)) : 0;

  return (
    <>
      <div className="flex items-center gap-1.5">
        {check.busy && <LoaderIcon className="text-muted-foreground size-3 animate-spin" />}
        <span className="text-muted-foreground min-w-0 truncate text-xs">
          {check.busy
            ? `оцінюю назву · ${seconds} с`
            : result && check.fresh
              ? `назва з кутом · ${BASIS[result.basis]}`
              : "оцінка назви"}
        </span>
        <InfoTip>
          <p>
            Чи напишеться з матеріалу форми змістовний сценарій, що дасть рівно те, що обіцяють назва й кут в
            «Описі». Матеріал — той самий, що в «10 назв»: дослідження, референси чи готовий текст; без нього
            модель судить, чи обіцянка конкретна й виконувана.
          </p>
          <p>
            10 — кожна обіцянка підкріплена фактами на всю довжину; 6 — частина обіцянки без фактів, буде вода;
            2 — назва обіцяє те, чого в матеріалі немає. Оцінюється обіцянка, а не тема.
          </p>
          <p>Модель — та, що в «Моделях» стоїть на «Опис для YouTube».</p>
        </InfoTip>
        {result && !check.busy && (
          <Button variant="ghost" size="sm" className="ml-auto h-6 shrink-0 px-1.5 text-xs" onClick={check.run}>
            <RefreshCwIcon className="size-3" />
            {check.fresh ? "ще раз" : "оцінити заново"}
          </Button>
        )}
      </div>

      {check.busy && (
        <div className="grid gap-2.5 py-1" aria-hidden>
          <Skeleton className="h-8 w-24" />
          <Skeleton className="h-4 w-11/12" />
          <Skeleton className="h-4 w-3/4" />
          <Skeleton className="h-4 w-2/3" />
        </div>
      )}

      {result && !check.busy && <Result result={result} stale={!check.fresh} />}

      {check.error && !check.busy && (
        <div className="flex flex-wrap items-center gap-x-2 gap-y-1">
          <span className="text-destructive text-xs">{check.error.message}</span>
          <Button variant="ghost" size="sm" className="h-6 px-1.5 text-xs" onClick={check.run}>
            ще раз
          </Button>
        </div>
      )}

      {!result && !check.busy && !check.error && (
        <Button variant="outline" size="sm" className="justify-self-start" onClick={check.run}>
          <GaugeIcon />
          оцінити
        </Button>
      )}
    </>
  );
}

function Result({ result, stale }: { result: Check; stale: boolean }) {
  const failed = result.refs.filter((r) => !r.read);
  return (
    <div className={cn("grid gap-3", stale && "opacity-50")}>
      {stale && <span className="text-warning text-xs">назва, кут чи матеріал змінились</span>}

      <div className="flex items-start gap-3">
        <span className={cn("text-3xl leading-none font-semibold tabular-nums", tone(result.score))}>
          {result.score}
          <span className="text-muted-foreground text-base font-normal">/10</span>
        </span>
        {result.verdict && <p className="text-sm leading-snug">{result.verdict}</p>}
      </div>

      {result.has.length > 0 && (
        <Points title="є в матеріалі" items={result.has} icon={<CheckIcon className="text-primary mt-0.5 size-3.5 shrink-0" />} />
      )}
      {result.missing.length > 0 && (
        <Points
          title="бракує"
          items={result.missing}
          icon={<TriangleAlertIcon className="text-warning mt-0.5 size-3.5 shrink-0" />}
        />
      )}
      {result.fix && (
        <div className="grid gap-1">
          <span className="text-muted-foreground text-xs">як підсилити</span>
          <p className="bg-sunken rounded-md border p-2 text-sm leading-snug">{result.fix}</p>
        </div>
      )}

      <div className="text-muted-foreground grid gap-1 border-t pt-2 text-xs">
        {failed.length > 0 && (
          <span>
            <span className="text-warning">не прочитано референсів: {failed.length}</span>
          </span>
        )}
        <span className="ml-auto" title="модель «Опису для YouTube» у формі">
          {result.modelTitle} · {Math.max(1, Math.round(result.durationMs / 1000))} с
        </span>
      </div>
    </div>
  );
}

function Points({ title, items, icon }: { title: string; items: string[]; icon: ReactNode }) {
  return (
    <div className="grid gap-1">
      <span className="text-muted-foreground text-xs">{title}</span>
      <ul className="grid gap-1">
        {items.map((item) => (
          <li key={item} className="flex items-start gap-1.5 text-sm leading-snug">
            {icon}
            <span className="min-w-0">{item}</span>
          </li>
        ))}
      </ul>
    </div>
  );
}
