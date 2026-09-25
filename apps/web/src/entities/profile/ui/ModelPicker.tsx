"use client";

import { useState, type ReactNode } from "react";
import type { Ability, ModelInfo, ProviderId, ProviderState } from "@/shared/api";
import { cn } from "@/shared/lib";
import { InfoTip, Input, Label, Note, ToggleGroup, ToggleGroupItem } from "@/shared/ui";
import { EffortPicker } from "./EffortPicker";
import { fits } from "../model/fit";
import { priceText } from "../model/price";

/**
 * Провайдер, модель і глибина.
 *
 * Три різні за природою вибори, тож і показані по-різному: провайдер — кілька
 * рівноправних вкладок, модель — перелік несумісних варіантів, глибина — одна
 * вісь від швидкого до розумного.
 *
 * Список моделей тепер приходить не з трьох рядків, а з чотирьох сотень, і
 * саме тому він влаштований так: безкоштовні першими, платні — за окремим
 * перемикачем, і пошук, коли варіантів більше за екран. Ховати платні за
 * перемикачем — не турбота про акуратність: випадково обрана платна модель
 * витрачає гроші мовчки, а помітити це можна аж у рахунку.
 *
 * Модель, яка не вміє потрібного цій задачі, лишається видимою, але
 * недоступною, і поруч написано чому. Мовчки її сховати означало б лишити
 * людину з питанням «а де ж вона».
 */

/** Скільки рядків показувати, поки не уточнили пошуком. */
const PAGE = 40;

export function ModelPicker({
  value,
  ability,
  models,
  providers,
  efforts,
  pricedAt,
  disabled,
  info,
  withEffort = true,
  onChange,
}: {
  value: { provider: ProviderId; model: string; effort: string | null };
  /** Що ця задача вимагає від моделі. */
  ability: Ability;
  models: ModelInfo[];
  providers: ProviderState[];
  efforts: string[];
  pricedAt?: string;
  disabled?: boolean;
  /** Пояснення за ⓘ біля підпису — що саме цей вибір зачепить. */
  info?: ReactNode;
  /**
   * Чи показувати глибину міркування. Ні — там, де виклик іде без міркувань
   * узагалі (короткий зміст новин): ряд перемикачів обіцяв би вибір, якого немає.
   */
  withEffort?: boolean;
  onChange: (next: { provider: ProviderId; model: string; effort: string | null }) => void;
}) {
  const [provider, setProvider] = useState<ProviderId>(value.provider);
  const [showPaid, setShowPaid] = useState(false);
  const [query, setQuery] = useState("");

  const state = providers.find((p) => p.id === provider);
  const mine = models.filter((m) => m.provider === provider);
  const hasPaid = mine.some((m) => m.confirm);

  const needle = query.trim().toLowerCase();
  const matched = mine.filter((m) => {
    if (m.confirm && !showPaid && m.id !== value.model) return false;
    if (!needle) return true;
    return m.id.toLowerCase().includes(needle) || m.title.toLowerCase().includes(needle);
  });

  // Обрана модель лишається в списку завжди — навіть коли вона з іншого
  // каталогу або не проходить пошук: мовчки підмінити чужий вибір своїм гірше,
  // ніж показати невідоме.
  const chosen = mine.find((m) => m.id === value.model);
  const visible = matched.slice(0, PAGE);
  if (provider === value.provider && chosen && !visible.includes(chosen)) visible.unshift(chosen);
  const hidden = matched.length - visible.length;

  const unknown = provider === value.provider && !chosen;

  return (
    <div className="grid gap-3">
      <div className="grid gap-1.5">
        <div className="flex flex-wrap items-center gap-x-3 gap-y-1">
          <span className="flex items-center gap-1">
            <Label asChild>
              <span>Модель</span>
            </Label>
            {info && <InfoTip>{info}</InfoTip>}
          </span>

          <ToggleGroup
            type="single"
            size="sm"
            value={provider}
            disabled={disabled}
            aria-label="Провайдер"
            onValueChange={(next) => next && setProvider(next as ProviderId)}
          >
            {providers.map((p) => (
              <ToggleGroupItem key={p.id} value={p.id}>
                {p.title}
              </ToggleGroupItem>
            ))}
          </ToggleGroup>

          {/* Пояснення до цін — у тому ж рядку, що й назва розділу. */}
          <span
            className="text-muted-foreground ml-auto text-xs"
            title={`Ціна за мільйон токенів.${pricedAt ? ` Прайс підписки звірено: ${pricedAt}.` : ""}`}
          >
            $ за млн: вхід / вихід
          </span>
        </div>

        {state && !state.ready && <Note className="text-xs">Ключа немає — {state.note}</Note>}

        {(hasPaid || mine.length > 12) && (
          <div className="flex flex-wrap items-center gap-2">
            {mine.length > 12 && (
              <Input
                value={query}
                disabled={disabled}
                placeholder="пошук моделі"
                className="h-8 max-w-56 text-xs"
                onChange={(e) => setQuery(e.target.value)}
              />
            )}
            {hasPaid && (
              <label className="text-muted-foreground flex items-center gap-1.5 text-xs">
                <input
                  type="checkbox"
                  checked={showPaid}
                  disabled={disabled}
                  onChange={(e) => setShowPaid(e.target.checked)}
                />
                {/* У Claude «платна» — це саме модель поза підпискою: гроші йдуть з usage credits. */}
                {provider === "anthropic" ? "показати поза підпискою" : "показати платні"}
              </label>
            )}
            <span className="text-muted-foreground ml-auto text-xs tabular-nums">
              {matched.length} з {mine.length}
            </span>
          </div>
        )}

        <div className="grid gap-1">
          {unknown && (
            <div className="border-destructive/40 bg-destructive/5 rounded-md border px-2 py-1.5 text-xs">
              {value.model} — немає в каталозі {state?.title ?? provider}, виберіть іншу
            </div>
          )}

          {visible.map((m) => {
            const why = fits(m, ability);
            const active = m.provider === value.provider && m.id === value.model;
            return (
              <button
                type="button"
                key={m.id}
                disabled={disabled || why !== null || state?.ready === false}
                onClick={() => onChange({ provider: m.provider, model: m.id, effort: value.effort })}
                title={m.title}
                className={cn(
                  "flex items-center gap-2.5 rounded-md border px-2 py-1.5 text-left transition-colors disabled:opacity-50",
                  active
                    ? "border-primary bg-primary/10"
                    : "bg-sunken hover:border-primary/40 hover:bg-accent/40",
                )}
              >
                {m.power > 0 && (
                  <span
                    className="text-primary shrink-0 font-mono text-xs tracking-tighter"
                    title={`сила ${m.power} з 3`}
                  >
                    {"▮".repeat(m.power)}
                    <span className="text-muted-foreground/40">
                      {"▯".repeat(Math.max(0, 3 - m.power))}
                    </span>
                  </span>
                )}

                {/* У недоступної моделі id — службова мітка CLI, а не ім'я: показуємо назву. */}
                <span className="min-w-0 shrink-0 truncate font-mono text-xs">
                  {m.unavailable ? m.title : m.id}
                </span>

                {/* Псевдонім — не модель: видно, у що саме його зараз розгортає Claude Code. */}
                {m.resolved && m.resolved !== m.id && (
                  <span className="text-muted-foreground shrink-0 font-mono text-xs" title={`Claude Code зараз розгортає ${m.id} у ${m.resolved}`}>
                    → {m.resolved}
                  </span>
                )}

                <span className="text-muted-foreground min-w-0 flex-1 truncate text-xs">
                  {why ?? m.purpose}
                </span>

                {!m.unavailable && m.contextK > 0 && (
                  <span className="text-muted-foreground shrink-0 font-mono text-xs tabular-nums">
                    {m.contextK}K
                  </span>
                )}

                {m.credits && (
                  <span
                    className="text-warning shrink-0 text-xs"
                    title="Поза підпискою: виклики списуються з usage credits — окремих грошей"
                  >
                    credits
                  </span>
                )}

                {!m.unavailable && (
                  <span
                    className={cn(
                      "shrink-0 font-mono text-xs tabular-nums",
                      m.free ? "text-primary" : "text-muted-foreground",
                    )}
                  >
                    {priceText(m)}
                  </span>
                )}
              </button>
            );
          })}

          {hidden > 0 && (
            <span className="text-muted-foreground px-2 py-1 text-xs">
              ще {hidden} — уточніть пошуком
            </span>
          )}
        </div>
      </div>

      {/* Глибини — ті, що модель приймає, якщо вона про них каже. Haiku не приймає
          жодної, і ряд перемикачів біля неї обіцяв би вибір, якого немає. */}
      {!withEffort ? null : chosen?.efforts && chosen.efforts.length === 0 ? (
        <Note className="text-xs">{chosen.title} — без глибини міркування</Note>
      ) : (
        <EffortPicker
          value={value.effort ?? "medium"}
          levels={chosen?.efforts ?? efforts}
          disabled={disabled}
          onChange={(level) =>
            onChange({ provider: value.provider, model: value.model, effort: level })
          }
        />
      )}
    </div>
  );
}
