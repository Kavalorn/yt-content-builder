import type { ModelInfo } from "@/shared/api";
import { cn } from "@/shared/lib";
import { Label } from "@/shared/ui";
import { EffortPicker } from "./EffortPicker";

/**
 * Модель і глибина.
 *
 * Два різні за природою вибори, тож і показані по-різному: модель — перелік
 * несумісних варіантів, глибина — одна вісь від швидкого до розумного.
 *
 * Раніше моделі стояли випадним списком із трьох слів, і з нього не випливало
 * нічого: ні що сильніше, ні що з них у п'ять разів дорожче за токен. Тепер
 * рядок відповідає на всі три питання одразу — сила смужкою, призначення
 * словами, ціна цифрами, — і впорядковані вони від найсильнішої до найдешевшої,
 * бо це та сама вісь, що й ціна.
 *
 * Рядок саме один на модель, а не два. Це налаштування чіпають раз на відео, а
 * стояло воно розгорнутим завжди й займало пів картки задачі — між тим, що
 * зараз робиться, і самим конвеєром. Призначення переїхало в той самий рядок
 * дрібним і обрізається, якщо не влазить: воно допомагає обрати вперше, а далі
 * очі шукають знайомий рядок за назвою.
 */
export function ModelPicker({
  model,
  effort,
  efforts,
  models,
  pricedAt,
  disabled,
  onChange,
}: {
  model: string;
  effort: string;
  efforts: string[];
  models: ModelInfo[];
  pricedAt?: string;
  disabled?: boolean;
  onChange: (next: { model: string; effort: string }) => void;
}) {
  // Модель із конфіга може не бути в каталозі — тоді рядок для неї порожній, але
  // видимий: мовчки підмінити чужий вибір своїм гірше, ніж показати невідоме.
  const known = models.some((m) => m.id === model);
  const list: ModelInfo[] = known
    ? models
    : [
        ...models,
        {
          id: model,
          title: model,
          power: 0,
          rank: "не з каталогу",
          purpose: "задана в config.json",
          price: { input: 0, output: 0, cacheRead: 0 },
          contextK: 0,
        },
      ];

  return (
    <div className="grid gap-3">
      <div className="grid gap-1.5">
        <div className="flex flex-wrap items-baseline gap-x-3">
          <Label asChild>
            <span>Модель</span>
          </Label>
          {/* Пояснення до цін — у тому ж рядку, що й назва розділу: окремою
              приміткою під списком воно займало три рядки заради факту, який
              потрібен один раз. */}
          <span
            className="text-muted-foreground ml-auto text-xs"
            title={`Ціна за мільйон токенів.${pricedAt ? ` Звірено: ${pricedAt}.` : ""} Читання з кешу вдесятеро дешевше — воно й вирішує вартість довгого прогону.`}
          >
            $ за млн: вхід / вихід
          </span>
        </div>

        <div className="grid gap-1">
          {list.map((m) => (
            <button
              type="button"
              key={m.id}
              disabled={disabled}
              onClick={() => onChange({ model: m.id, effort })}
              className={cn(
                "flex items-center gap-2.5 rounded-md border px-2 py-1.5 text-left transition-colors disabled:opacity-50",
                m.id === model
                  ? "border-primary bg-primary/10"
                  : "bg-sunken hover:border-primary/40 hover:bg-accent/40",
              )}
            >
              <span
                className="text-primary shrink-0 font-mono text-xs tracking-tighter"
                title={`сила ${m.power} з 3`}
              >
                {"▮".repeat(m.power)}
                <span className="text-muted-foreground/40">
                  {"▯".repeat(Math.max(0, 3 - m.power))}
                </span>
              </span>

              <span className="shrink-0 font-mono text-xs">{m.id}</span>

              <span className="text-muted-foreground min-w-0 flex-1 truncate text-xs">
                {m.purpose}
              </span>

              {m.price.input > 0 && (
                <span className="text-muted-foreground shrink-0 font-mono text-xs tabular-nums">
                  ${m.price.input} / ${m.price.output}
                </span>
              )}
            </button>
          ))}
        </div>
      </div>

      <EffortPicker
        value={effort}
        levels={efforts}
        disabled={disabled}
        onChange={(level) => onChange({ model, effort: level })}
      />
    </div>
  );
}
