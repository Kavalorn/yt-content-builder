"use client";

import { useEffect, useState } from "react";
import type { VideoAppInfo, YouTubeChannel } from "@/shared/api";
import { cn } from "@/shared/lib";
import {
  Button,
  Checkbox,
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  ErrorNote,
  InfoTip,
  Input,
  Label,
  Note,
  Select,
  SelectContent,
  SelectItem,
  SelectSeparator,
  SelectTrigger,
  SelectValue,
  Textarea,
} from "@/shared/ui";
import { useChannelApp } from "@/entities/youtube";
import {
  useConstitution,
  useCreateApp,
  useInstallApp,
  useSaveConstitution,
  useVideoApps,
} from "@/entities/video-app";

/**
 * Відео-аппа каналу — Remotion-проєкт із його стилем і конституцією.
 *
 * Нові відео каналу робляться в ній; уже заведені лишаються там, де їх
 * почали, — їхні сцени й рендер лежать у тій теці. Тому зміна аппи тут
 * стосується лише того, що ще буде.
 *
 * Нова аппа заводиться порожньою: каркас Remotion і заготовка конституції.
 * Палітру, шрифти, фон і оверлей складає перше відео й записує в конституцію —
 * тож її редактор тут же, поруч: саме в ній людина вписує новому каналу те,
 * що знає наперед.
 */

const NEW = "__new__";

/** Ім'я теки з назви чи @ручки — так само, як його порахує сервер. */
const suggest = (channel: YouTubeChannel): string =>
  (channel.handle?.replace(/^@/, "") || channel.title)
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, 40);

function AppState({ app }: { app: VideoAppInfo }) {
  const install = useInstallApp();
  const tone = app.install.running
    ? "text-muted-foreground"
    : app.problem
      ? "text-warning"
      : "text-muted-foreground";

  return (
    <span className={cn("inline-flex flex-wrap items-center gap-2 text-xs", tone)}>
      {app.install.running
        ? "ставлю залежності…"
        : (app.problem ?? `готова · ${app.videos} відео`)}
      {!app.install.running && app.remotion && !app.installed && (
        <Button size="sm" variant="outline" disabled={install.isPending} onClick={() => install.mutate(app.path)}>
          Поставити залежності
        </Button>
      )}
    </span>
  );
}

export function ChannelApp({ channel }: { channel: YouTubeChannel }) {
  const { data } = useVideoApps();
  const bind = useChannelApp();
  const [creating, setCreating] = useState(false);
  const [editing, setEditing] = useState<string | null>(null);

  const apps = (data?.apps ?? []).filter((a) => a.remotion);
  const current = data?.apps.find((a) => a.path === channel.app) ?? null;
  const shared = current?.channels.filter((c) => c.id !== channel.id) ?? [];
  const log = current?.install.running || current?.install.error ? current.install.log.slice(-4) : [];

  return (
    <section className="grid gap-2">
      <div className="flex items-center gap-1">
        <Label asChild>
          <span>Відео-аппа</span>
        </Label>
        <InfoTip>
          <p>
            Remotion-проєкт зі стилем і конституцією каналу. Нові відео робляться в ній, уже заведені
            лишаються там, де їх почали.
          </p>
          <p>Нова аппа порожня: палітру, шрифти й фон складе перше відео.</p>
          {shared.length > 0 && <p>Спільна аппа — стиль і компоненти в каналів одні.</p>}
        </InfoTip>
      </div>

      {!channel.app && (
        <Note className="text-warning text-xs">Аппи ще немає — нові відео не заводяться</Note>
      )}

      <div className="flex flex-wrap items-center gap-2">
        <Select
          value={channel.app ?? ""}
          onValueChange={(value) =>
            value === NEW ? setCreating(true) : bind.mutate({ id: channel.id, app: value })
          }
        >
          <SelectTrigger size="sm" className="w-72">
            <SelectValue placeholder="аппу не обрано" />
          </SelectTrigger>
          <SelectContent>
            {apps.map((app) => {
              const others = app.channels.filter((c) => c.id !== channel.id);
              return (
                <SelectItem key={app.path} value={app.path}>
                  {app.name}
                  {others.length > 0 && (
                    <span className="text-muted-foreground"> · {others.map((c) => c.title).join(", ")}</span>
                  )}
                </SelectItem>
              );
            })}
            {apps.length > 0 && <SelectSeparator />}
            <SelectItem value={NEW}>+ Нова порожня аппа…</SelectItem>
          </SelectContent>
        </Select>

        {current && <AppState app={current} />}

        {current?.constitution && (
          <Button size="sm" variant="ghost" onClick={() => setEditing(current.path)}>
            Конституція
          </Button>
        )}

        {channel.appInherited && channel.app && (
          <span className="text-muted-foreground text-xs">з config.json</span>
        )}
      </div>

      {shared.length > 0 && (
        <Note className="text-xs">спільна з: {shared.map((c) => c.title).join(", ")}</Note>
      )}
      {log.length > 0 && (
        <pre className="bg-background text-muted-foreground max-h-24 overflow-auto rounded border p-2 font-mono text-[11px] whitespace-pre-wrap">
          {log.join("\n")}
        </pre>
      )}
      {current?.install.error && <Note className="text-destructive text-xs">{current.install.error}</Note>}
      <ErrorNote error={bind.error} />

      {creating && <CreateAppDialog channel={channel} onClose={() => setCreating(false)} />}
      {editing && <ConstitutionDialog path={editing} onClose={() => setEditing(null)} />}
    </section>
  );
}

/**
 * Завести порожню аппу під канал.
 *
 * Скіли Remotion — не стиль іншого каналу, а довідка про сам Remotion, тож
 * галочка стоїть; прибрати її варто, лише якщо хочеться зовсім голого каркаса.
 */
function CreateAppDialog({ channel, onClose }: { channel: YouTubeChannel; onClose: () => void }) {
  const create = useCreateApp();
  const [name, setName] = useState(() => suggest(channel));
  const [skills, setSkills] = useState(true);
  const { data } = useVideoApps();

  return (
    <Dialog open onOpenChange={(open) => !open && !create.isPending && onClose()}>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>Нова аппа для «{channel.title}»</DialogTitle>
          <DialogDescription className="flex items-center gap-1">
            Порожній Remotion-проєкт і заготовка конституції
            <InfoTip>
              <p>
                Без компонентів інших каналів. Палітру, шрифти, фон і оверлей складе перше відео й
                запише в конституцію — поправити її можна тут же.
              </p>
              <p>Залежності ставляться у фоні, кілька хвилин.</p>
            </InfoTip>
          </DialogDescription>
        </DialogHeader>

        <div className="grid gap-1.5">
          <div className="flex items-center gap-1">
            <Label htmlFor="app-name">Ім'я</Label>
            <InfoTip>Латиниця, цифри й дефіс.</InfoTip>
          </div>
          <div className="flex items-center gap-1 text-sm">
            <span className="text-muted-foreground font-mono">{data?.dir ?? "apps"}/video-</span>
            <Input
              id="app-name"
              className="h-8 font-mono text-sm"
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder="second-brain"
            />
          </div>
        </div>

        <div className="flex items-center gap-1">
          <label className="flex items-center gap-2 text-sm">
            <Checkbox checked={skills} onCheckedChange={(next) => setSkills(next === true)} />
            Скіли Remotion (remotion-dev/skills)
          </label>
          <InfoTip>Довідка про сам Remotion, без стилю інших каналів.</InfoTip>
        </div>

        <ErrorNote error={create.error} />
        <DialogFooter>
          <Button variant="ghost" disabled={create.isPending} onClick={onClose}>
            Скасувати
          </Button>
          <Button
            disabled={create.isPending || !name.trim()}
            onClick={() =>
              create.mutate({ name: name.trim(), channel: channel.id, skills }, { onSuccess: onClose })
            }
          >
            {create.isPending ? "заводжу…" : "Завести"}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}

/**
 * Конституція аппи — `CLAUDE.md`, яку модель читає на кожному кроці.
 *
 * Номери правил тут не косметика: промпти конвеєра посилаються на правила 1, 4,
 * 5, 12 і 14 саме номерами, тож дописувати краще в кінець, а не перенумеровувати.
 */
function ConstitutionDialog({ path, onClose }: { path: string; onClose: () => void }) {
  const { data, error } = useConstitution(path);
  const save = useSaveConstitution();
  const [text, setText] = useState<string | null>(null);

  useEffect(() => {
    if (data && text === null) setText(data.text);
  }, [data, text]);

  const changed = text !== null && data !== undefined && text !== data.text;

  return (
    <Dialog open onOpenChange={(open) => !open && !save.isPending && onClose()}>
      <DialogContent className="max-w-4xl">
        <DialogHeader>
          <DialogTitle>Конституція · {path}</DialogTitle>
          <DialogDescription className="flex items-center gap-1">
            Правила 1, 4, 5, 12 і 14 не перенумеровуйте
            <InfoTip>
              CLAUDE.md аппи — модель читає його на кожному кроці. Промпти посилаються на ці правила
              за номерами, тож нове дописуйте в кінець.
            </InfoTip>
          </DialogDescription>
        </DialogHeader>

        <ErrorNote error={error} />
        <Textarea
          className="h-[60vh] font-mono text-xs [field-sizing:fixed]"
          value={text ?? ""}
          disabled={text === null}
          onChange={(e) => setText(e.target.value)}
        />

        <ErrorNote error={save.error} />
        <DialogFooter>
          <Button variant="ghost" disabled={save.isPending} onClick={onClose}>
            Закрити
          </Button>
          <Button
            disabled={!changed || save.isPending}
            onClick={() => text !== null && save.mutate({ path, text }, { onSuccess: onClose })}
          >
            {save.isPending ? "зберігаю…" : "Зберегти"}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
