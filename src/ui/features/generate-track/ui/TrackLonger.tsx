import { useState } from "react";
import { cn, fmt } from "@/shared/lib";
import { Button, ErrorNote, Field, FieldRow, Input, Note, Textarea } from "@/shared/ui";
import { useBench, useMakeLonger } from "@/entities/catalog";

/**
 * Той самий трек, але потрібної довжини.
 *
 * Вдалий чотирихвилинний трек під двадцятихвилинне відео не покладеш, а
 * описувати той самий настрій наново, з пам'яті, — лотерея. Тому рецепт
 * береться з самого треку: опис, темп, тональність, зерно. Далі це звичайна
 * генерація.
 *
 * Саме генерація, а не добудова наявного звуку. Продовжити файл модель уміє,
 * але на стику чути шов: у контексті вона бачить кінець п'єси й дограє його.
 * Тут виходить цілісна річ — ціною того, що звук інший: той самий задум іншим
 * дублем. Форма про це каже прямо, бо інакше людина чекала б свій трек.
 *
 * Довжина задається хвилинами й секундами, бо ціль тут не кругла: підкладку
 * підганяють під озвучку, а та буває 17:42.
 */
export function TrackLonger({
  track,
  onClose,
}: {
  track: { name: string; path: string; durationSec: number | null; caption: string | null };
  onClose?: () => void;
}) {
  const have = track.durationSec ?? 0;

  // Типова ціль — двадцять хвилин відео; якщо трек уже довший, пропонуємо
  // наступну хвилину, щоб форма ніколи не відкривалась із неможливим числом.
  const [minutes, setMinutes] = useState(() => Math.max(20, Math.ceil(have / 60) + 1));
  const [seconds, setSeconds] = useState(0);
  const [prompt, setPrompt] = useState(track.caption ?? "");

  const { data: bench } = useBench();
  const longer = useMakeLonger();

  const target = Math.max(0, Math.round(minutes) * 60 + Math.round(seconds));
  // Кнопка називається «подовжити», тож коротшої версії вона не робить: мовчки
  // зробити зворотне було б несподіванкою.
  const enough = target > have;
  const busy = longer.isPending || bench?.running === true;

  return (
    <div className="bg-card grid gap-3 rounded-lg border p-3">
      <FieldRow>
        <Field label="Хвилин">
          <Input
            type="number"
            min={0}
            max={60}
            value={minutes}
            disabled={busy}
            onChange={(e) => setMinutes(Number(e.target.value) || 0)}
          />
        </Field>
        <Field label="Секунд">
          <Input
            type="number"
            min={0}
            max={59}
            value={seconds}
            disabled={busy}
            onChange={(e) => setSeconds(Number(e.target.value) || 0)}
          />
        </Field>
      </FieldRow>

      <Field
        label="Опис"
        hint={
          track.caption
            ? "опис самого треку — правте, якщо довша версія має звучати інакше"
            : "опису в треку немає: порожньо — з config.json, і звучання може поїхати"
        }
      >
        <Textarea
          rows={2}
          value={prompt}
          disabled={busy}
          placeholder="spacious ambient pad, no drums, soft analog warmth"
          onChange={(e) => setPrompt(e.target.value)}
        />
      </Field>

      <ErrorNote error={longer.error} />

      <div className="flex flex-wrap items-start gap-3">
        <Button
          disabled={busy || !enough}
          title={bench?.running ? "верстак зайнятий — дочекайтесь або зупиніть прогін" : undefined}
          onClick={() =>
            longer.mutate(
              { longerThan: track.path, durationSec: target, prompt: prompt.trim() },
              { onSuccess: () => onClose?.() },
            )
          }
        >
          Подовжити
        </Button>
        {onClose && (
          <Button variant="ghost" disabled={longer.isPending} onClick={onClose}>
            ні
          </Button>
        )}
        <Note className={cn("flex-1", !enough && "text-warning")}>
          {enough
            ? `${fmt.clock(target)} звуку — приблизно стільки ж роботи відеокарти. ` +
              "Це не продовження запису, а генерація наново за рецептом цього треку: " +
              "той самий опис, темп, тональність і зерно. Настрій буде той самий, " +
              "музика — інша: той самий звук на іншій довжині не повторюється. " +
              "Оригінал лишиться на місці; прогін видно в картці «Новий трек»."
            : `Трек уже ${fmt.clock(have)} — ця кнопка робить довшу версію, не коротшу.`}
        </Note>
      </div>
    </div>
  );
}
