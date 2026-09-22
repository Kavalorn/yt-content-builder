"use client";

import { Button, ErrorNote, Note } from "@/shared/ui";
import { ProfileRows, type ProfileChoice } from "@/entities/profile";
import { useDefaults, useSaveDefaults } from "@/entities/settings";

/**
 * Модель, з якою створюються нові задачі, — на кожен крок окремо.
 *
 * Те саме, що в картці відео, тільки на крок раніше: там вибір стосується
 * одного видео, тут — усіх наступних. Саме тому панель одна й та сама, а не
 * схожа: правила придатності, ціна й питання про платну модель мусять бути
 * однакові, бо вони й є однакові.
 *
 * Перекриття в самій задачі це не чіпає: там вибір свідомо зроблений для
 * конкретного відео й має перемагати.
 */
export function DefaultModels() {
  const { data } = useDefaults();
  const save = useSaveDefaults();

  if (!data) return null;

  const value: Record<string, ProfileChoice> = Object.fromEntries(
    Object.entries(data.profiles).map(([key, profile]) => [
      key,
      { provider: profile.provider, model: profile.model, effort: profile.effort },
    ]),
  );

  return (
    <div className="grid gap-2">
      <div className="flex flex-wrap items-baseline gap-x-3">
        <span className="text-sm font-medium">Моделі для нових задач</span>
        <Button
          variant="ghost"
          size="sm"
          className="ml-auto"
          disabled={save.isPending}
          onClick={() => save.mutate({ reset: true })}
        >
          повернути з конфігу
        </Button>
      </div>

      <ProfileRows
        payload={data}
        value={value}
        disabled={save.isPending}
        note="Діє на задачі, створені після цього. Уже заведені лишаються зі своїм вибором."
        onChange={(key, choice, confirmedPaid) =>
          save.mutate({ [key]: choice, confirmPaid: confirmedPaid })
        }
        onPreset={(profiles, confirmedPaid) =>
          save.mutate({ ...profiles, confirmPaid: confirmedPaid })
        }
      />

      <ErrorNote error={save.error} />
      <Note className="text-xs">
        Вибір лежить у базі й перекриває `config.json`. Кнопка повертає до того, що в конфігу.
      </Note>
    </div>
  );
}
