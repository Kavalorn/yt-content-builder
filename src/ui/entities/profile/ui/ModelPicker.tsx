import type { ModelInfo } from "@/shared/api";
import { cx } from "@/shared/lib";
import { EffortSlider } from "./EffortSlider";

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
    <>
      <div className="field models">
        <span className="field-label">Модель</span>

        {list.map((m) => (
          <button
            type="button"
            key={m.id}
            className={cx("model", m.id === model && "on")}
            disabled={disabled}
            onClick={() => onChange({ model: m.id, effort })}
          >
            <span className="model-power" title={`сила ${m.power} з 3`}>
              <i>{"▮".repeat(m.power)}</i>
              {"▯".repeat(Math.max(0, 3 - m.power))}
            </span>

            <b>{m.id}</b>
            <span className="model-title">{m.title}</span>
            <span className="model-what">{m.purpose}</span>

            {m.price.input > 0 && (
              <span className="model-price" title="вхід / вихід за мільйон токенів">
                ${m.price.input} / ${m.price.output}
              </span>
            )}
          </button>
        ))}

        <span className="field-hint">
          Ціна за мільйон токенів: вхід / вихід{pricedAt ? `. Звірено: ${pricedAt}` : ""}. Читання
          з кешу вдесятеро дешевше — воно й вирішує вартість довгого прогону.
        </span>
      </div>

      <EffortSlider
        value={effort}
        levels={efforts}
        disabled={disabled}
        onChange={(level) => onChange({ model, effort: level })}
      />
    </>
  );
}
