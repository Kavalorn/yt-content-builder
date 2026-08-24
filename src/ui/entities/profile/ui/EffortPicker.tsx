import { Label, Note, ToggleGroup, ToggleGroupItem } from "@/shared/ui";

/**
 * Глибина міркування — та сама, що `/effort` у Claude Code.
 *
 * Був випадний список, і він брехав про природу вибору: у списку значення
 * рівноправні й непорівнянні, а тут вони лежать на одній осі — від швидко й
 * дешево до повільно й розумно. Тому рівні стоять у ряд, а не пунктами, і над
 * ними підписані кінці осі: видно, куди рухаєшся.
 *
 * Повзунка тут навмисно немає, хоч у Claude Code він є. Рівнів чотири, вони
 * названі словами, і клацнути по слову — рівно один рух; повзунок над тими
 * самими словами був другим органом керування для одного значення, і
 * єдине, що він додавав, — питання «а чим вони відрізняються».
 *
 * Порядок рівнів беремо з сервера як є — він же й порядок осі.
 */

/** Останній рівень б'є по гаманцю сильніше за решту — про це варто сказати. */
const MAX_NOTE = "Може з'їсти купу токенів і думати довше, ніж треба. Лише для найважчого.";

export function EffortPicker({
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
  // Значення з конфіга може не бути в списку сервера — тоді воно стає першим
  // рівнем, а не мовчки підміняється сусіднім.
  const scale = levels.includes(value) ? levels : [value, ...levels];

  return (
    <div className="grid gap-2">
      <Label asChild>
        <span>Глибина</span>
      </Label>

      <div className="text-muted-foreground flex justify-between text-xs">
        <span>швидше</span>
        <span>розумніше</span>
      </div>

      <ToggleGroup
        type="single"
        size="sm"
        value={value}
        disabled={disabled}
        aria-label="Глибина міркування"
        className="w-full *:flex-1"
        onValueChange={(next) => next && onChange(next)}
      >
        {scale.map((level) => (
          <ToggleGroupItem key={level} value={level}>
            {level}
          </ToggleGroupItem>
        ))}
      </ToggleGroup>

      {value === "max" && <Note className="text-xs">{MAX_NOTE}</Note>}
    </div>
  );
}
