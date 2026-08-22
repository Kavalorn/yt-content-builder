import { cx } from "@/shared/lib";

/**
 * Глибина міркування — тим самим повзунком, що й `/effort` у Claude Code.
 *
 * Був випадний список, і він брехав про природу вибору: у списку значення
 * рівноправні й непорівнянні, а тут вони лежать на одній осі — від швидко й
 * дешево до повільно й розумно. Саме тому в Claude Code це смуга з «Faster»
 * ліворуч і «Smarter» праворуч, а не перелік: видно, куди рухаєшся.
 *
 * Порядок рівнів беремо з сервера як є — він же й порядок осі.
 */

/** Останній рівень б'є по гаманцю сильніше за решту — про це варто сказати. */
const MAX_NOTE =
  "Може з'їсти купу токенів і думати довше, ніж треба. Лише для найважчого.";

export function EffortSlider({
  value,
  levels,
  disabled,
  onChange,
}: {
  value: string;
  levels: string[];
  disabled?: boolean;
  onChange: (level: string) => void;
}) {
  // Значення з конфіга може не бути в списку сервера — тоді воно стає нульовою
  // поділкою, а не мовчки підміняється сусіднім.
  const scale = levels.includes(value) ? levels : [value, ...levels];
  const index = scale.indexOf(value);
  const last = scale.length - 1;

  return (
    <div className="field effort">
      <span className="field-label">Глибина</span>

      <div className="effort-ends">
        <span>швидше</span>
        <span>розумніше</span>
      </div>

      <input
        type="range"
        className="effort-range"
        min={0}
        max={last}
        step={1}
        value={index}
        disabled={disabled}
        aria-label="Глибина міркування"
        onChange={(e) => onChange(scale[Number(e.target.value)]!)}
      />

      <div className="effort-levels">
        {scale.map((level, i) => (
          <button
            key={level}
            type="button"
            className={cx("effort-level", i === index && "on")}
            disabled={disabled}
            onClick={() => onChange(level)}
          >
            {level}
          </button>
        ))}
      </div>

      {value === "max" && <span className="field-hint">{MAX_NOTE}</span>}
    </div>
  );
}
