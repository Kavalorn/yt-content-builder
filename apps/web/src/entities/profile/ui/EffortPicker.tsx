import { InfoTip, Label, Note, ToggleGroup, ToggleGroupItem } from "@/shared/ui";

/**
 * Глибина міркування — та сама, що `/effort` у Claude Code.
 *
 * Був випадний список, і він брехав про природу вибору: у списку значення
 * рівноправні й непорівнянні, а тут вони лежать на одній осі — від швидко й
 * дешево до повільно й розумно. Тому рівні стоять у ряд, а не пунктами.
 *
 * Повзунка тут навмисно немає, хоч у Claude Code він є. Рівнів чотири, вони
 * названі словами, і клацнути по слову — рівно один рух; повзунок над тими
 * самими словами був другим органом керування для одного значення, і
 * єдине, що він додавав, — питання «а чим вони відрізняються».
 *
 * Кінці осі підписані в тому ж рядку, що й назва, а не окремою смужкою над
 * перемикачем: три рядки заради одного вибору — це багато для налаштування,
 * яке чіпають раз на відео, а сам напрямок осі однаково зрозумілий із порядку
 * слів.
 *
 * Порядок рівнів беремо з сервера як є — він же й порядок осі.
 */

/** Останній рівень б'є по гаманцю сильніше за решту — про це варто сказати. */
const MAX_NOTE = "max — купа токенів, лише для найважчого";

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
    <div className="grid gap-1.5">
      <div className="flex flex-wrap items-center gap-x-3 gap-y-1">
        <span className="flex items-center gap-1">
          <Label asChild>
            <span>Глибина</span>
          </Label>
          <InfoTip>
            Те саме, що /effort у Claude Code: вище — розумніше, але довше й дорожче. max може думати
            довше, ніж треба.
          </InfoTip>
        </span>
        <span className="text-muted-foreground text-xs">швидше → розумніше</span>

        <ToggleGroup
          type="single"
          size="sm"
          value={value}
          disabled={disabled}
          aria-label="Глибина міркування"
          className="ml-auto"
          onValueChange={(next) => next && onChange(next)}
        >
          {scale.map((level) => (
            <ToggleGroupItem key={level} value={level}>
              {level}
            </ToggleGroupItem>
          ))}
        </ToggleGroup>
      </div>

      {value === "max" && <Note className="text-warning text-xs">{MAX_NOTE}</Note>}
    </div>
  );
}
