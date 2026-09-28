import { THUMB_VARIABLES } from "@/shared/api";
import {
  Checkbox,
  ErrorNote,
  Field,
  InfoTip,
  Label,
  Note,
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/shared/ui";
import { useConfigureThumbTemplates, useThumbTemplates } from "@/entities/catalog";

const KREA = "__krea";

/**
 * Налаштування кроку мініатюри: з яким шаблоном заводяться нові задачі й чи
 * перевіряє Клод напис у режимі «авто». Самі шаблони складають і пробують у
 * пісочниці нижче.
 */
export function ThumbStepSettings() {
  const { data, isPending } = useThumbTemplates();
  const configure = useConfigureThumbTemplates();
  const templates = data?.templates ?? [];

  return (
    <div className="grid gap-4 sm:grid-cols-[minmax(0,320px)_minmax(0,1fr)] sm:items-end">
      <Field
        as="div"
        label="Шаблон за замовчуванням"
        info={
          <div className="grid gap-2">
            <p>
              З ним заводяться нові задачі; у формі задачі його можна змінити. З шаблоном кадр
              малює модель OpenRouter за його промптом і референсами, без Клода; без шаблону — Krea,
              як раніше.
            </p>
            <p>Змінні промпту підставляються з задачі:</p>
            <ul className="grid gap-0.5">
              {THUMB_VARIABLES.map((v) => (
                <li key={v.name}>
                  <code>{`{{${v.name}}}`}</code> — {v.hint}
                </li>
              ))}
            </ul>
          </div>
        }
      >
        <Select
          value={data?.defaultId ?? KREA}
          disabled={isPending || configure.isPending}
          onValueChange={(v) => configure.mutate({ defaultId: v === KREA ? null : v })}
        >
          <SelectTrigger>
            <SelectValue />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value={KREA}>Krea — без шаблону</SelectItem>
            {templates.map((t) => (
              <SelectItem key={t.id} value={t.id} hint={t.note}>
                {t.name}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
      </Field>

      <div className="flex items-center gap-2 pb-2">
        <Checkbox
          id="thumb-claude-check"
          checked={data?.claudeCheck ?? false}
          disabled={isPending || configure.isPending}
          onCheckedChange={(on) => configure.mutate({ claudeCheck: on === true })}
        />
        <Label htmlFor="thumb-claude-check">Клод перевіряє напис у режимі «авто»</Label>
        <InfoTip>
          Лише для задач із шаблоном. Вимкнено — у режимі «авто» далі йде перший кадр. Увімкнено —
          Клод дивиться на кадри й бере той, де напис без помилок, або просить ще пачку; промпт він не
          пише й не править. Кожна пачка — ще платні кадри й виклик Клода.
        </InfoTip>
      </div>

      {templates.length === 0 && !isPending && (
        <Note className="text-xs sm:col-span-2">Шаблонів ще немає — складіть у пісочниці нижче</Note>
      )}
      <ErrorNote error={configure.error} />
    </div>
  );
}
