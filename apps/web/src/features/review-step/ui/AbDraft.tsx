import { ArrowLeftRightIcon } from "lucide-react";
import { letterOf } from "@/entities/ab-test";
import { fileUrl } from "@/shared/api";
import { Badge, Button, InfoTip, Input } from "@/shared/ui";

/**
 * A/B-тест у картці — ще до вивантаження.
 *
 * Лише B і C: A — це мініатюра й назва вище, і повторювати їх тут означало б
 * показати те саме двічі. Кожен варіант — картинка з кроку мініатюри, а під
 * нею назва, як у стрічці. Порожня назва — «як у A»: тоді варіант тестує лише
 * мініатюру.
 *
 * Варіант — один кейс, тож і головним він стає цілим: «зробити A» міняє з A
 * і картинку, і назву. Тут, а не на кроці мініатюри, — бо лише тут видно
 * обидві.
 *
 * Без картинок тесту блоку немає зовсім: назви без картинок не тестуються.
 * На канал через API не їде нічого з цього — тест людина запускає в Studio, і
 * після вивантаження все це лежить набором у панелі публікації.
 */
export function AbDraft({
  thumbs,
  titles,
  disabled,
  onChange,
  onPromote,
  onSwap,
}: {
  /** Мініатюри B і C з кроку мініатюри. */
  thumbs: string[];
  /** Назви під ними, у тому самому порядку. */
  titles: string[];
  disabled: boolean;
  onChange: (titles: string[]) => void;
  /** Варіант стає головним: 0 — B, 1 — C. */
  onPromote: (variant: number) => void;
  /** Варіант міняється місцями з попереднім: 1 — C стає B. */
  onSwap: (variant: number) => void;
}) {
  if (!thumbs.length) return null;

  const slots = thumbs.map((_, i) => titles[i] ?? "");

  return (
    <div className="grid gap-2">
      <span className="flex items-center gap-1 text-sm font-medium">
        A/B-тест
        <InfoTip>
          <p>
            Варіанти для тесту в YouTube Studio: глядачі бачать їх порівну, лишається той, що дав
            більше часу перегляду. A — мініатюра й назва вище, B і C — тут.
          </p>
          <p>
            Порожня назва — як у A: тоді тест лише мініатюр. «Інші назви» підставляють назви самі,
            поки поля порожні. Через API на канал іде лише A.
          </p>
          <p>
            «Зробити A» міняє варіант із головною цілим — і картинку, і назву; колишня A стає на
            його місце. Так само B і C міняються місцями між собою.
          </p>
        </InfoTip>
      </span>

      <div className="grid max-w-2xl gap-3 sm:grid-cols-2">
        {thumbs.map((file, i) => {
          const letter = letterOf(i + 1);
          return (
            <figure key={file} className="grid min-w-0 content-start gap-2">
              <img
                src={`${fileUrl(file)}&w=420`}
                alt={`мініатюра ${letter}`}
                className="aspect-video w-full rounded-md border object-cover"
              />
              <figcaption className="grid gap-1.5">
                <div className="flex items-center gap-2">
                  <Badge variant="secondary">{letter}</Badge>
                  <Input
                    value={slots[i]}
                    maxLength={100}
                    disabled={disabled}
                    aria-label={`назва ${letter}`}
                    placeholder="назва як у A"
                    onChange={(e) => onChange(slots.map((v, j) => (j === i ? e.target.value : v)))}
                  />
                </div>
                <div className="flex flex-wrap items-center gap-1">
                  <Button
                    variant="ghost"
                    size="sm"
                    className="h-7 w-fit px-2 text-xs"
                    disabled={disabled}
                    title="картинка й назва стануть головними, а теперішні A — на місце цього варіанта"
                    onClick={() => onPromote(i)}
                  >
                    зробити A
                  </Button>
                  {i > 0 && (
                    <Button
                      variant="ghost"
                      size="sm"
                      className="h-7 w-fit px-2 text-xs"
                      disabled={disabled}
                      title={`поміняти місцями з ${letterOf(i)} — картинку разом із назвою`}
                      onClick={() => onSwap(i)}
                    >
                      <ArrowLeftRightIcon className="size-3" />
                      {letterOf(i)}
                    </Button>
                  )}
                </div>
              </figcaption>
            </figure>
          );
        })}
      </div>
    </div>
  );
}
