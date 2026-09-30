import { useState } from "react";
import { CheckIcon, SaveIcon, StarIcon, TrashIcon, XIcon } from "lucide-react";
import { defaultTemplateOf, type ThumbTemplate, type ThumbTemplateInput } from "@/shared/api";
import { cn } from "@/shared/lib";
import {
  Button,
  ErrorNote,
  InfoTip,
  Input,
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/shared/ui";
import {
  useConfigureThumbTemplates,
  useCreateThumbTemplate,
  useDeleteThumbTemplate,
  useThumbTemplates,
  useUpdateThumbTemplate,
} from "@/entities/catalog";
import { useActiveChannel } from "@/entities/youtube";

const NONE = "__none";
/** Як на сервері: довший опис той відхилить. */
const NOTE_MAX = 300;

/**
 * Шаблони кроку мініатюри — прямо в пісочниці: тут рецепт і складають, і
 * пробують. Вибраний шаблон розкладається в поля (модель, промпт, референси,
 * розмір, параметри); «Зберегти» кладе поточні поля назад у нього, «Як
 * новий» — у новий шаблон.
 *
 * Зірочка — шаблон за замовчуванням обраного каналу: шаблони спільні, а
 * типовий у кожного каналу свій. Інший канал — перемкнутись на нього в шапці
 * або обрати на картці «Крок мініатюри».
 */
export function TemplateBar({
  loadedId,
  onLoad,
  collect,
}: {
  loadedId: string | null;
  onLoad: (template: ThumbTemplate | null) => void;
  /** Поточні поля пісочниці як рецепт — без назви й опису. */
  collect: () => Omit<ThumbTemplateInput, "name" | "note">;
}) {
  const { data } = useThumbTemplates();
  const { channel } = useActiveChannel();
  const defaultId = defaultTemplateOf(data, channel?.id);
  const create = useCreateThumbTemplate();
  const update = useUpdateThumbTemplate();
  const remove = useDeleteThumbTemplate();
  const configure = useConfigureThumbTemplates();

  const [naming, setNaming] = useState(false);
  const [name, setName] = useState("");
  const [confirmDelete, setConfirmDelete] = useState(false);
  /** Правлений опис — чий він: відкритого шаблону чи (`null`) майбутнього нового. */
  const [draft, setDraft] = useState<{ of: string | null; note: string } | null>(null);

  const templates = data?.templates ?? [];
  const loaded = templates.find((t) => t.id === loadedId) ?? null;
  const isDefault = Boolean(loaded && defaultId === loaded.id);
  const busy = create.isPending || update.isPending || remove.isPending || configure.isPending;
  const note = draft && draft.of === (loaded?.id ?? null) ? draft.note : (loaded?.note ?? "");

  const open = (template: ThumbTemplate | null) => {
    setConfirmDelete(false);
    setDraft(null);
    onLoad(template);
  };

  const saveAsNew = () => {
    if (!name.trim()) return;
    create.mutate(
      { ...collect(), name: name.trim(), note },
      {
        onSuccess: (state) => {
          setNaming(false);
          setName("");
          // Новий шаблон — останній у списку: у пісочниці тепер відкритий він.
          const fresh = state.templates.at(-1);
          if (fresh) open(fresh);
        },
      },
    );
  };

  return (
    <div className="bg-sunken grid gap-2 rounded-md border p-3">
      <div className="flex flex-wrap items-center gap-2">
        <span className="flex items-center gap-1 text-sm font-medium">
          Шаблон
          <InfoTip>
            Шаблон — рецепт кроку мініатюри: модель, промпт зі змінними, референси, розмір і
            параметри. Вибраний шаблон розкладається в поля нижче; «Зберегти» кладе поточні поля
            назад у нього. Зірочка — шаблон за замовчуванням для нових задач обраного каналу.
            Опис — для себе, моделі він не йде; у списках шаблонів він під назвою.
          </InfoTip>
        </span>
        <Select
          value={loaded?.id ?? NONE}
          onValueChange={(v) => open(v === NONE ? null : (templates.find((t) => t.id === v) ?? null))}
        >
          <SelectTrigger className="h-8 min-w-48 flex-1 sm:flex-none">
            <SelectValue />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value={NONE}>без шаблону</SelectItem>
            {templates.map((t) => (
              <SelectItem key={t.id} value={t.id} hint={t.note}>
                {t.id === defaultId ? `★ ${t.name}` : t.name}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>

        {loaded && (
          <>
            <Button
              variant="outline"
              size="sm"
              disabled={busy}
              title="покласти поточні поля в цей шаблон"
              onClick={() => update.mutate({ ...collect(), name: loaded.name, note, id: loaded.id })}
            >
              <SaveIcon />
              Зберегти
            </Button>
            <Button
              variant="ghost"
              size="icon-sm"
              disabled={busy}
              aria-pressed={isDefault}
              title={
                channel
                  ? `${isDefault ? "шаблон за замовчуванням" : "зробити шаблоном за замовчуванням"} каналу «${channel.title}»`
                  : isDefault
                    ? "шаблон за замовчуванням"
                    : "зробити шаблоном за замовчуванням"
              }
              onClick={() => configure.mutate({ channel: channel?.id ?? null, defaultId: isDefault ? null : loaded.id })}
            >
              <StarIcon className={cn(isDefault && "fill-amber-400 text-amber-400")} />
            </Button>
            {confirmDelete ? (
              <span className="flex items-center gap-1 text-xs">
                видалити?
                <Button
                  variant="ghost"
                  size="icon-sm"
                  disabled={busy}
                  title="так, видалити"
                  onClick={() =>
                    remove.mutate(loaded.id, { onSuccess: () => open(null) })
                  }
                >
                  <CheckIcon />
                </Button>
                <Button variant="ghost" size="icon-sm" title="ні" onClick={() => setConfirmDelete(false)}>
                  <XIcon />
                </Button>
              </span>
            ) : (
              <Button
                variant="ghost"
                size="icon-sm"
                disabled={busy}
                title="видалити шаблон"
                onClick={() => setConfirmDelete(true)}
              >
                <TrashIcon />
              </Button>
            )}
          </>
        )}

        {naming ? (
          <span className="flex flex-1 items-center gap-1 sm:flex-none">
            <Input
              autoFocus
              value={name}
              placeholder="назва шаблону"
              className="h-8 w-48"
              onChange={(e) => setName(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === "Enter") saveAsNew();
                if (e.key === "Escape") setNaming(false);
              }}
            />
            <Button size="icon-sm" disabled={busy || !name.trim()} title="зберегти" onClick={saveAsNew}>
              <CheckIcon />
            </Button>
            <Button variant="ghost" size="icon-sm" title="скасувати" onClick={() => setNaming(false)}>
              <XIcon />
            </Button>
          </span>
        ) : (
          <Button variant="ghost" size="sm" disabled={busy} onClick={() => setNaming(true)}>
            Як новий
          </Button>
        )}
      </div>
      {(loaded || naming) && (
        <Input
          value={note}
          maxLength={NOTE_MAX}
          placeholder="опис — для себе"
          aria-label="опис шаблону"
          className="h-8"
          onChange={(e) => setDraft({ of: loaded?.id ?? null, note: e.target.value })}
        />
      )}
      <ErrorNote error={create.error ?? update.error ?? remove.error ?? configure.error} />
    </div>
  );
}
