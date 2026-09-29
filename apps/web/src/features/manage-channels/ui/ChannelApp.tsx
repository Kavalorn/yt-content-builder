"use client";

import { useEffect, useState } from "react";
import type { VideoAppInfo, YouTubeChannel } from "@/shared/api";
import { cn } from "@/shared/lib";
import {
  Button,
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  ErrorNote,
  InfoTip,
  Label,
  Note,
  Textarea,
} from "@/shared/ui";
import {
  useConstitution,
  useEnsureChannelApp,
  useInstallApps,
  useSaveConstitution,
  useVideoApps,
} from "@/entities/video-app";

/**
 * Тека каналу у відео-аппі — його композиції, компоненти, ресурси й
 * конституція, окремо від інших каналів. Спільні з ними лише залежності
 * Remotion, тож і їхній стан тут: без них не збереться жоден кадр.
 *
 * Тека заводиться сама, щойно канал підключили; кнопка — для каналу, якому
 * тоді не вдалось. Нова тека порожня: палітру, шрифти, фон і оверлей складає
 * перше відео й записує в конституцію — тож її редактор тут же, поруч: саме в
 * ній людина вписує новому каналу те, що знає наперед.
 */

function AppState({ app, installing }: { app: VideoAppInfo; installing: boolean }) {
  const tone = !installing && app.problem ? "text-warning" : "text-muted-foreground";
  return (
    <span className={cn("text-xs", tone)}>
      {installing ? "ставлю залежності…" : (app.problem ?? `готова · ${app.videos} відео`)}
    </span>
  );
}

export function ChannelApp({ channel }: { channel: YouTubeChannel }) {
  const { data } = useVideoApps();
  const ensure = useEnsureChannelApp();
  const install = useInstallApps();
  const [editing, setEditing] = useState<string | null>(null);

  const current = data?.apps.find((a) => a.path === channel.app) ?? null;
  const installing = data?.install.running ?? false;
  const log = data && (installing || data.install.error) ? data.install.log.slice(-4) : [];

  return (
    <section className="grid gap-2">
      <div className="flex items-center gap-1">
        <Label asChild>
          <span>Тека каналу</span>
        </Label>
        <InfoTip>
          <p>
            Композиції, компоненти, ресурси й конституція каналу — у відео-аппі, окремо від інших
            каналів. Спільні з ними лише залежності Remotion.
          </p>
          <p>Нова тека порожня: палітру, шрифти й фон складе перше відео.</p>
        </InfoTip>
      </div>

      <div className="flex flex-wrap items-center gap-2">
        {channel.app ? (
          <span className="font-mono text-xs">{channel.app}</span>
        ) : (
          <Button size="sm" variant="outline" disabled={ensure.isPending} onClick={() => ensure.mutate(channel.id)}>
            {ensure.isPending ? "заводжу…" : "Завести теку"}
          </Button>
        )}

        {current && <AppState app={current} installing={installing} />}

        {current?.constitution && (
          <Button size="sm" variant="ghost" onClick={() => setEditing(current.path)}>
            Конституція
          </Button>
        )}

        {channel.appInherited && channel.app && (
          <span className="text-muted-foreground text-xs">з config.json</span>
        )}
      </div>

      {data && !data.installed && !installing && (
        <div className="flex flex-wrap items-center gap-2">
          <Note className="text-warning text-xs">Залежності {data.root} не встановлено</Note>
          <Button size="sm" variant="outline" disabled={install.isPending} onClick={() => install.mutate()}>
            Поставити залежності
          </Button>
        </div>
      )}
      {log.length > 0 && (
        <pre className="bg-background text-muted-foreground max-h-24 overflow-auto rounded border p-2 font-mono text-[11px] whitespace-pre-wrap">
          {log.join("\n")}
        </pre>
      )}
      {data?.install.error && <Note className="text-destructive text-xs">{data.install.error}</Note>}
      <ErrorNote error={ensure.error ?? install.error} />

      {editing && <ConstitutionDialog path={editing} onClose={() => setEditing(null)} />}
    </section>
  );
}

/**
 * Конституція каналу — `CLAUDE.md` його теки, яку модель читає на кожному кроці.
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
              CLAUDE.md теки каналу — модель читає його на кожному кроці. Промпти посилаються на ці
              правила за номерами, тож нове дописуйте в кінець.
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
