"use client";

import { ArrowUpCircleIcon, LoaderIcon, RefreshCwIcon } from "lucide-react";
import type { ModelInfo } from "@/shared/api";
import { fmt } from "@/shared/lib";
import { Button, Checkbox, ErrorNote, InfoTip } from "@/shared/ui";
import { ClaudeAccount } from "@/features/claude-login";
import { useCheckClaude, useClaudeAutoUpdate, useClaudeCatalog, useUpdateClaude } from "../api/claude";

/**
 * Звідки список моделей підписки — і чи не відстав Claude Code.
 *
 * Список не записаний у код: сервер питає його в самого Claude Code при
 * старті й далі раз на шість годин. Тут видно, коли це було й з якою версією
 * CLI, — і головне: модель, яка вже вийшла, але цьому CLI ще недоступна. Про
 * неї не треба дізнаватись із новин — вона стоїть тут жовтим рядком із
 * кнопкою оновлення, а з увімкненою галочкою сервер оновить CLI сам, щойно
 * жоден виклик моделі не йтиме.
 */
export function ClaudeStatus({ models }: { models: ModelInfo[] }) {
  const { data } = useClaudeCatalog();
  const check = useCheckClaude();
  const update = useUpdateClaude();
  const auto = useClaudeAutoUpdate();

  if (!data) return null;

  const checking = data.checking || check.isPending;
  const updating = data.updating || update.isPending;
  const busy = checking || updating;
  const said = update.data?.note ?? check.data?.note;

  return (
    <div className="grid gap-1.5 text-xs">
      <div className="text-muted-foreground flex flex-wrap items-center gap-x-2 gap-y-1">
        <span className="min-w-0 flex-1">
          {data.version ? `Claude Code ${data.version}` : "CLI ще не звірявся"}
          {data.plan && ` · ${data.plan}`}
          {` · моделей: ${data.models}`}
          {data.checkedAt ? ` · звірено ${fmt.stamp(data.checkedAt)}` : " · вбудований список"}
        </span>
        <Button variant="ghost" size="sm" className="h-7" disabled={busy} onClick={() => check.mutate()}>
          {checking ? <LoaderIcon className="animate-spin" /> : <RefreshCwIcon />}
          {checking ? "звіряю…" : "перевірити зараз"}
        </Button>
        {data.waiting.length === 0 && (
          <Button variant="ghost" size="sm" className="h-7" disabled={busy} onClick={() => update.mutate()}>
            {updating ? <LoaderIcon className="animate-spin" /> : <ArrowUpCircleIcon />}
            {updating ? "оновлюю…" : "оновити Claude Code"}
          </Button>
        )}
      </div>

      <ClaudeAccount />

      {/* Що саме віддає CLI: пункт меню → модель, якою він піде. Псевдонім сам по
          собі нічого не каже — `opus` учора був Opus 5, сьогодні Opus 5.5. */}
      {models.some((m) => m.resolved) && (
        <div className="flex flex-wrap items-center gap-1.5">
          <span className="text-muted-foreground flex items-center gap-0.5">
            Claude Code віддає:
            <InfoTip>
              Пункт меню → модель, якою він піде. Якою моделлю пішов кожен виклик насправді, видно в
              картці відео, у «куди пішли токени»: там модель, яку назвав сервер Anthropic.
            </InfoTip>
          </span>
          {models.map((m) => (
            <span
              key={m.id}
              title={m.title}
              className="bg-background/60 rounded border px-1.5 py-0.5 font-mono"
            >
              {m.id}
              {m.resolved && m.resolved !== m.id && (
                <span className="text-muted-foreground"> → {m.resolved}</span>
              )}
            </span>
          ))}
        </div>
      )}
      {data.error && (
        <span className="text-warning">
          Не звірилось: {data.error}. У списку — останні відомі моделі.
        </span>
      )}

      {data.waiting.map((model) => (
        <div
          key={model.title}
          className="border-warning/40 bg-warning/5 flex flex-wrap items-center gap-x-3 gap-y-1.5 rounded-md border px-2.5 py-1.5"
        >
          <span className="min-w-0 flex-1 text-sm">
            <b>{model.title}</b> уже вийшла — {model.reason}.
          </span>
          <Button size="sm" className="h-7" disabled={busy} onClick={() => update.mutate()}>
            {updating ? <LoaderIcon className="animate-spin" /> : <ArrowUpCircleIcon />}
            {updating ? "оновлюю Claude Code…" : "оновити Claude Code"}
          </Button>
        </div>
      ))}

      <div className="flex items-center gap-1">
        <label className="flex items-center gap-2">
          <Checkbox
            checked={data.autoUpdate}
            disabled={auto.isPending}
            onCheckedChange={(next) => auto.mutate(next === true)}
          />
          Оновлювати Claude Code самостійно
        </label>
        <InfoTip>
          Коли вийшла модель, якої цей CLI ще не знає, сервер оновить його сам — щойно не йтиме жоден
          виклик моделі.
        </InfoTip>
      </div>

      {data.lastUpdate && (
        <span className={data.lastUpdate.ok ? "text-muted-foreground" : "text-warning"}>
          {data.lastUpdate.note} · {fmt.stamp(data.lastUpdate.at)}
        </span>
      )}
      {said && <span className="text-warning">{said}</span>}
      <ErrorNote error={check.error ?? update.error ?? auto.error} />
    </div>
  );
}
