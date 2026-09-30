import { THUMB_VARIABLES, defaultTemplateOf, type ThumbTemplate } from "@/shared/api";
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
import { ChannelAvatar, useActiveChannel } from "@/entities/youtube";

const NONE = "__none";

/**
 * Налаштування кроку мініатюри: з яким шаблоном заводяться нові задачі
 * кожного каналу й чи перевіряє Клод напис у режимі «авто». Самі шаблони
 * спільні — їх складають і пробують у пісочниці нижче, — а типовий у кожного
 * каналу свій: у різних каналів різний вигляд мініатюр.
 */
export function ThumbStepSettings() {
  const { data, isPending } = useThumbTemplates();
  const { channels } = useActiveChannel();
  const configure = useConfigureThumbTemplates();
  const templates = data?.templates ?? [];
  const disabled = isPending || configure.isPending || templates.length === 0;

  const picker = (channel: string | null, className?: string) => (
    <Select
      value={defaultTemplateOf(data, channel) ?? NONE}
      disabled={disabled}
      onValueChange={(v) => configure.mutate({ channel, defaultId: v === NONE ? null : v })}
    >
      <SelectTrigger className={className}>
        <SelectValue />
      </SelectTrigger>
      <SelectContent>
        <SelectItem value={NONE}>не обрано</SelectItem>
        {templates.map((t: ThumbTemplate) => (
          <SelectItem key={t.id} value={t.id} hint={t.note}>
            {t.name}
          </SelectItem>
        ))}
      </SelectContent>
    </Select>
  );

  return (
    <div className="grid gap-4 sm:grid-cols-[minmax(0,420px)_minmax(0,1fr)] sm:items-end">
      <Field
        as="div"
        label="Шаблон за замовчуванням"
        info={
          <div className="grid gap-2">
            <p>
              У кожного каналу свій. З ним заводяться нові задачі каналу; у формі задачі його можна
              змінити. Задача без свого шаблону бере типовий свого каналу, коли дійде до кроку.
              Каналу без типового — «не обрано»: крок спитає, а не візьме шаблон сусіда.
            </p>
            <p>Кадр малює модель OpenRouter за промптом шаблону й референсами, без Клода.</p>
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
        {channels.length === 0 ? (
          picker(null)
        ) : (
          <div className="grid gap-2">
            {channels.map((channel) => (
              <div key={channel.id} className="flex min-w-0 items-center gap-2">
                <ChannelAvatar channel={channel} size="sm" />
                <span className="min-w-0 flex-1 truncate text-sm">{channel.title}</span>
                {picker(channel.id, "w-52 shrink-0")}
              </div>
            ))}
          </div>
        )}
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
          Вимкнено — у режимі «авто» далі йде перший кадр. Увімкнено —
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
