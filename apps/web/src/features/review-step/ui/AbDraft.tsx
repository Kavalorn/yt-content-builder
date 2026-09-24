import { AbThumbs, letterOf } from "@/entities/ab-test";
import { Badge, Field, Input, Note } from "@/shared/ui";

/**
 * A/B-тест у картці — ще до вивантаження.
 *
 * Назва A — поле вище, мініатюра A — обрана на кроці «Мініатюра». Тут лише
 * B і C: дві назви поруч і кадри, відібрані в тест на кроці мініатюри. На
 * канал через API не їде нічого з цього — тест людина запускає в Studio, і
 * після вивантаження все це лежить набором у панелі публікації.
 */
export function AbDraft({
  titles,
  thumbs,
  disabled,
  onChange,
}: {
  /** Назви B і C, як лежать у картці. */
  titles: string[];
  /** Мініатюри для тесту: A перша, далі B і C. Без A — показувати нічого. */
  thumbs: string[];
  disabled: boolean;
  onChange: (titles: string[]) => void;
}) {
  const slots = [titles[0] ?? "", titles[1] ?? ""];

  return (
    <Field
      as="div"
      label="A/B-тест"
      info={
        <>
          <p>
            Набір для тесту в YouTube Studio: до трьох назв і мініатюр, глядачі бачать їх порівну,
            лишається та, що дала більше часу перегляду.
          </p>
          <p>
            A — назва вище й обрана мініатюра. Кадри B і C позначають на кроці «Мініатюра»; назви
            B і C «Інші назви» підставляють самі, поки поля порожні.
          </p>
          <p>Через API на канал ідуть лише A. Решта чекає в панелі публікації.</p>
        </>
      }
    >
      <div className="grid gap-1.5">
        {slots.map((value, i) => (
          <div key={i} className="flex items-center gap-2">
            <Badge variant="secondary">{letterOf(i + 1)}</Badge>
            <Input
              value={value}
              maxLength={100}
              disabled={disabled}
              aria-label={`назва ${letterOf(i + 1)}`}
              placeholder={`назва ${letterOf(i + 1)}`}
              onChange={(e) => onChange(slots.map((v, j) => (j === i ? e.target.value : v)))}
            />
          </div>
        ))}
      </div>

      {thumbs.length > 1 ? (
        <AbThumbs className="mt-1 max-w-md" files={thumbs} kept={null} decided={false} />
      ) : (
        <Note className="text-xs">кадри B і C позначають на кроці «Мініатюра»</Note>
      )}
    </Field>
  );
}
