"use client";

import { Button, ErrorNote, InfoTip } from "@/shared/ui";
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
      <div className="flex flex-wrap items-center gap-x-3">
        <span className="flex items-center gap-1">
          <span className="text-sm font-medium">Моделі для нових задач</span>
          <InfoTip>
            <p>Діє на задачі, створені після цього. Уже заведені лишаються зі своїм вибором.</p>
            <p>Вибір лежить у базі й перекриває config.json; «повернути з конфігу» — назад до нього.</p>
          </InfoTip>
        </span>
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
        onChange={(key, choice, confirmedPaid) =>
          save.mutate({ [key]: choice, confirmPaid: confirmedPaid })
        }
        onPreset={(profiles, confirmedPaid) =>
          save.mutate({ ...profiles, confirmPaid: confirmedPaid })
        }
      />

      <ErrorNote error={save.error} />
    </div>
  );
}
