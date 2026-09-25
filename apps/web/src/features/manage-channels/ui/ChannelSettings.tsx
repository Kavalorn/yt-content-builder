"use client";

import { useEffect, useMemo, useState } from "react";
import {
  BPM_MAX,
  BPM_MIN,
  PRIVACIES,
  YT_CATEGORIES,
  YT_LANGUAGES,
  type ChannelSettingKey,
  type ChannelSettings as Settings,
  type Privacy,
  type YouTubeChannel,
} from "@/shared/api";
import {
  Button,
  ErrorNote,
  InfoTip,
  Input,
  Label,
  Note,
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
  Textarea,
} from "@/shared/ui";
import { useChannelSettings } from "@/entities/youtube";

/**
 * Своє в каналу: мова, категорія, приватність, стиль підкладки, ніша.
 *
 * Колись це був один рядок у `config.json` на всі канали. Тепер у кожного
 * своє, і зберігається кнопкою, а не на кожну літеру: приватність і категорія
 * одразу йдуть у картки відео, що чекають публікації, і проміжне значення туди
 * потрапити не повинно.
 */

const PRIVACY_TITLES: Record<Privacy, string> = {
  private: "Приватно",
  unlisted: "За посиланням",
  public: "Публічно",
};

const TITLES: Record<ChannelSettingKey, string> = {
  language: "мова",
  categoryId: "категорія",
  privacy: "приватність",
  musicCaption: "підкладка",
  musicBpm: "темп",
  niche: "ніша",
};

/** Значення, якого немає у списку (вписане руками в конфіг), лишається видимим. */
const withCurrent = (list: { id: string; title: string }[], current: string) =>
  list.some((item) => item.id === current) ? list : [{ id: current, title: current }, ...list];

export function ChannelSettings({ channel }: { channel: YouTubeChannel }) {
  const save = useChannelSettings();
  const [draft, setDraft] = useState<Settings>(channel.settings);
  const savedKey = JSON.stringify(channel.settings);

  // Збережене змінилось ззовні — підхопити. За відбитком, а не за об'єктом:
  // кожне перечитування стану дає новий об'єкт, і правка стиралася б на ходу.
  useEffect(() => setDraft(JSON.parse(savedKey) as Settings), [savedKey]);

  const changed = useMemo(
    () =>
      (Object.keys(draft) as ChannelSettingKey[]).filter(
        (key) => String(draft[key]).trim() !== String(channel.settings[key]),
      ),
    [draft, channel.settings],
  );

  const set = <K extends ChannelSettingKey>(key: K, value: Settings[K]) =>
    setDraft((prev) => ({ ...prev, [key]: value }));

  const submit = () => {
    const patch: Partial<Settings> = {};
    for (const key of changed) Object.assign(patch, { [key]: draft[key] });
    save.mutate({ id: channel.id, settings: patch });
  };

  const inherited = channel.inherited.filter((key) => !changed.includes(key));

  /**
   * Зробити взяте з конфігу своїм, нічого не міняючи.
   *
   * Поки значення «як у config.json», правка конфігу під інший канал зачепить і
   * цей. Записані в канал, вони від конфігу більше не залежать.
   */
  const own = () => {
    const patch: Partial<Settings> = {};
    for (const key of channel.inherited) Object.assign(patch, { [key]: channel.settings[key] });
    save.mutate({ id: channel.id, settings: patch });
  };

  return (
    <section className="grid gap-3">
      <div className="grid gap-3 sm:grid-cols-3">
        <div className="grid gap-1.5">
          <Label className="text-xs">Мова відео</Label>
          <Select value={draft.language} onValueChange={(v) => set("language", v)}>
            <SelectTrigger size="sm">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              {withCurrent(YT_LANGUAGES, draft.language).map((l) => (
                <SelectItem key={l.id} value={l.id}>
                  {l.title} <span className="text-muted-foreground font-mono">{l.id}</span>
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>

        <div className="grid gap-1.5">
          <Label className="text-xs">Категорія</Label>
          <Select value={draft.categoryId} onValueChange={(v) => set("categoryId", v)}>
            <SelectTrigger size="sm">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              {withCurrent(YT_CATEGORIES, draft.categoryId).map((c) => (
                <SelectItem key={c.id} value={c.id}>
                  {c.title}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>

        <div className="grid gap-1.5">
          <Label className="text-xs">Приватність за замовчуванням</Label>
          <Select value={draft.privacy} onValueChange={(v) => set("privacy", v as Privacy)}>
            <SelectTrigger size="sm">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              {PRIVACIES.map((p) => (
                <SelectItem key={p} value={p}>
                  {PRIVACY_TITLES[p]}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>
      </div>

      <div className="grid gap-1.5">
        <div className="flex items-center gap-1">
          <Label className="text-xs" htmlFor={`caption-${channel.id}`}>
            Стиль фонової музики
          </Label>
          <InfoTip>
            Опис і темп для ACE-Step. Діють на відео, де підкладку генерують; обрана з каталогу
            лишається як є.
          </InfoTip>
        </div>
        <Textarea
          id={`caption-${channel.id}`}
          className="min-h-14 text-sm"
          value={draft.musicCaption}
          onChange={(e) => set("musicCaption", e.target.value)}
        />
        <div className="flex flex-wrap items-center gap-2">
          <Label className="text-xs" htmlFor={`bpm-${channel.id}`}>
            Темп, BPM
          </Label>
          <Input
            id={`bpm-${channel.id}`}
            type="number"
            min={BPM_MIN}
            max={BPM_MAX}
            className="h-8 w-24 text-sm"
            value={draft.musicBpm}
            onChange={(e) => set("musicBpm", Number(e.target.value))}
          />
        </div>
      </div>

      <div className="grid gap-1.5">
        <div className="flex items-center gap-1">
          <Label className="text-xs" htmlFor={`niche-${channel.id}`}>
            Ніша
          </Label>
          <InfoTip>
            <p>
              Одним-двома реченнями — піде в конституцію нової відео-аппи каналу. Порожньо — там
              лишиться місце, щоб описати нішу пізніше.
            </p>
            <p>
              За нею ж, разом із назвами відео каналу, новини в «Раніше за відео» отримують оцінку
              «під канал». Переписали нішу — старі оцінки складуться наново.
            </p>
          </InfoTip>
        </div>
        <Input
          id={`niche-${channel.id}`}
          className="h-8 text-sm"
          value={draft.niche}
          placeholder={channel.title}
          onChange={(e) => set("niche", e.target.value)}
        />
      </div>

      <div className="flex flex-wrap items-center gap-3">
        <Button size="sm" disabled={changed.length === 0 || save.isPending} onClick={submit}>
          {save.isPending ? "зберігаю…" : "Зберегти налаштування"}
        </Button>
        {changed.length > 0 && (
          <Button size="sm" variant="ghost" disabled={save.isPending} onClick={() => setDraft(channel.settings)}>
            Скасувати
          </Button>
        )}
        {inherited.length > 0 && (
          <>
            <Note className="text-xs">
              з config.json: {inherited.map((key) => TITLES[key]).join(", ")}
            </Note>
            {changed.length === 0 && (
              <Button
                size="sm"
                variant="ghost"
                disabled={save.isPending}
                title="записати ці значення в канал — тоді правка config.json їх більше не зачепить"
                onClick={own}
              >
                Зробити своїми
              </Button>
            )}
          </>
        )}
      </div>

      <ErrorNote error={save.error} />
    </section>
  );
}
