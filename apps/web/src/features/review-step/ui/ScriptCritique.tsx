import { useState } from "react";
import { CheckIcon, SparklesIcon, Undo2Icon } from "lucide-react";
import { useFileText } from "@/shared/api";
import { cn, fmt } from "@/shared/lib";
import { Badge, Button, Checkbox, ErrorNote, InfoTip, Label } from "@/shared/ui";
import { useEditScript } from "@/entities/job";
import type { ScriptReviewArtifact } from "../model/artifacts";

/**
 * Оцінка сценарію як ролика для каналу — і правка за нею.
 *
 * Зауваження — галочками: модель пише їх як редактор, а погоджується з ними
 * людина. Те, що вже виправлено за цією оцінкою, стоїть знятим — вдруге
 * переписувати те саме ні до чого.
 *
 * Компонент монтується наново на кожну нову оцінку й кожну правку за нею
 * (`key` у батька): вибір галочок належить саме цій оцінці.
 */
export function ScriptCritique({
  jobId,
  review,
  text,
  scriptPath,
  beforeFixPath,
  waiting,
  locked,
  fixing,
  onFix,
}: {
  jobId: string;
  review: ScriptReviewArtifact;
  /** Поточний текст сценарію — щоб знати, чи є що повертати. */
  text: string;
  scriptPath: string;
  beforeFixPath?: string;
  /** Крок чекає «далі» — лише тоді текст ще можна міняти. */
  waiting: boolean;
  /** Текст саме правлять руками чи модель над ним працює. */
  locked: boolean;
  fixing: boolean;
  onFix: (issues: number[]) => void;
}) {
  const fixed = new Set(review.fixed ?? []);
  const [skip, setSkip] = useState(() => new Set(review.fixed ?? []));
  const picked = review.issues.flatMap((_, i) => (skip.has(i) ? [] : [i]));

  const { data: before } = useFileText(beforeFixPath);
  const revert = useEditScript(jobId);
  const canRevert = waiting && before !== undefined && before.trim() !== text.trim();

  const toggle = (i: number) =>
    setSkip((was) => {
      const next = new Set(was);
      if (next.has(i)) next.delete(i);
      else next.add(i);
      return next;
    });

  return (
    <div className="grid gap-2">
      <div className="flex flex-wrap items-center gap-x-2 gap-y-1">
        <span className="flex items-center gap-1">
          <Label asChild>
            <span>Оцінка</span>
          </Label>
          <InfoTip>
            <p>
              Модель сценарію читає текст як редактор ролика для цього каналу — за CLAUDE.md його теки: вступ і
              перші двадцять секунд, чи виконано обіцянку назви, як текст слухається, темп, зайве. Це не фактчек:
              цифри й імена вона не звіряє.
            </p>
            <p>Оцінка не міняє тексту. Нове «Переписати» її прибирає.</p>
          </InfoTip>
        </span>
        {review.score !== null && (
          <Badge variant={review.score >= 8 ? "default" : review.score >= 6 ? "secondary" : "warning"}>
            {review.score}/10
          </Badge>
        )}
        <span className="text-muted-foreground ml-auto text-xs tabular-nums">
          {review.model && `${fmt.shortModel(review.model)} · `}
          {fmt.stamp(review.at)}
        </span>
      </div>

      {review.verdict && <p className="text-sm">{review.verdict}</p>}

      {review.strengths.length > 0 && (
        <ul className="grid gap-0.5 text-xs">
          {review.strengths.map((s, i) => (
            <li key={i} className="text-muted-foreground flex gap-1.5">
              <CheckIcon className="text-primary mt-0.5 size-3 shrink-0" />
              {s}
            </li>
          ))}
        </ul>
      )}

      <div className="grid gap-1.5">
        {review.issues.map((issue, i) => (
          <label
            key={`${i}-${issue.title}`}
            className={cn(
              "bg-sunken flex gap-2.5 rounded-md border-l-2 border-l-warning p-2 text-xs",
              waiting && "cursor-pointer has-disabled:cursor-default",
            )}
          >
            {waiting && (
              <Checkbox
                className="mt-0.5"
                checked={!skip.has(i)}
                disabled={locked}
                onCheckedChange={() => toggle(i)}
              />
            )}
            <span className="grid min-w-0 gap-1">
              <span className="flex flex-wrap items-baseline gap-x-2 gap-y-0.5">
                <span className="text-sm font-medium">{issue.title}</span>
                {issue.block !== null && (
                  <span className="text-muted-foreground tabular-nums">блок {issue.block}</span>
                )}
                {fixed.has(i) && <Badge variant="outline">виправлено</Badge>}
              </span>
              {issue.detail && issue.detail !== issue.title && (
                <span className="text-muted-foreground">{issue.detail}</span>
              )}
              {issue.quote && (
                <q className="border-l-border border-l-2 pl-2 italic before:content-none after:content-none">
                  {issue.quote}
                </q>
              )}
            </span>
          </label>
        ))}
      </div>

      {waiting && (
        <div className="flex flex-wrap items-center gap-1">
          <Button size="sm" disabled={locked || picked.length === 0} onClick={() => onFix(picked)}>
            {fixing ? "переписую…" : `Виправити (${picked.length})`}
          </Button>
          <InfoTip>
            <p>
              Модель сценарію перепише текст лише за вибраними зауваженнями: решта лишається слово в слово, блоків
              стільки ж, довжина в межах десяти відсотків, нових фактів не додає.
            </p>
            <p>
              Новий текст іде тим самим шляхом, що й правка руками: у той самий файл і на замір. Попередній лягає поруч —
              «Повернути до правки» поверне його.
            </p>
          </InfoTip>
          {canRevert && (
            <Button
              size="sm"
              variant="ghost"
              className="ml-auto gap-1"
              disabled={locked || revert.isPending}
              onClick={() => before !== undefined && revert.mutate({ text: before, path: scriptPath })}
            >
              <Undo2Icon className="size-3.5" />
              Повернути до правки
            </Button>
          )}
        </div>
      )}

      <ErrorNote error={revert.error} />
    </div>
  );
}

/** Кнопка в шапці тексту: оцінка не міняє сценарію, тож доступна й після кроку. */
export function ReviewButton({ pending, disabled, onClick }: { pending: boolean; disabled: boolean; onClick: () => void }) {
  return (
    <Button variant="ghost" size="sm" className="h-7 gap-1 px-2 text-xs" disabled={disabled} onClick={onClick}>
      <SparklesIcon className="size-3" />
      {pending ? "оцінюю…" : "Оцінити"}
    </Button>
  );
}
