"use client";

import { useState } from "react";
import type { YouTubeChannel, YouTubeStatus } from "@/shared/api";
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
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
  Textarea,
} from "@/shared/ui";
import { QuotaBar, useAddClient, useConsent, useYouTube, type AddedClient } from "@/entities/youtube";

/**
 * Через який проєкт Google Cloud канал ходить у YouTube — і чия це квота.
 *
 * Квота належить проєкту: канали спільного проєкту ділять десять тисяч
 * одиниць на добу, тобто шість вивантажень на всіх. Свій проєкт — свої шість.
 * Перейти на інший проєкт — це нова згода через його клієнт: токен, виданий
 * одним клієнтом, інший не прийме.
 */

type Consent = ReturnType<typeof useConsent>;

const SHARED = "__shared__";

export function ChannelProject({ channel, consent }: { channel: YouTubeChannel; consent: Consent }) {
  const { data: status } = useYouTube();
  const [adding, setAdding] = useState(false);
  const [via, setVia] = useState<string>(channel.client.clientId ?? SHARED);

  const others = (status?.clients ?? []).filter((c) => c.clientId !== channel.client.clientId);
  const target = via === SHARED ? null : via;
  const moving = target !== channel.client.clientId;

  return (
    <section className="grid gap-2">
      <div className="flex items-center gap-1">
        <Label asChild>
          <span>Проєкт Google Cloud і квота</span>
        </Label>
        <InfoTip>
          <p>
            Квота належить проєкту: 10 000 одиниць на добу, тобто шість вивантажень. Спільний проєкт
            ділять усі канали без свого, власний — лише його канали.
          </p>
          <p>
            Перейти на інший проєкт — це нова згода через його клієнт. Канал і його відео лишаються ті
            самі.
          </p>
        </InfoTip>
      </div>

      <QuotaBar channel={channel.id} />

      <div className="flex flex-wrap items-center gap-2">
        {(others.length > 0 || channel.client.own) && (
          <>
            <Select value={via} onValueChange={setVia}>
              <SelectTrigger size="sm" className="w-64">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value={SHARED}>спільний проєкт</SelectItem>
                {channel.client.clientId && (
                  <SelectItem value={channel.client.clientId}>
                    свій проєкт №{channel.client.project}
                  </SelectItem>
                )}
                {others.map((c) => (
                  <SelectItem key={c.clientId} value={c.clientId}>
                    проєкт №{c.project}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
            <Button
              size="sm"
              variant="outline"
              disabled={!moving || consent.busy || (target === null && !status?.configured)}
              title="нова згода через обраний проєкт — канал і його відео лишаються ті самі"
              onClick={() => consent.open(channel.id, target)}
            >
              {consent.waitingFor(channel.id) ? "чекаю згоди…" : "Перейти через згоду"}
            </Button>
          </>
        )}

        <Button size="sm" variant="ghost" onClick={() => setAdding(true)}>
          Свій проєкт…
        </Button>
      </div>

      {adding && status && (
        <OwnProjectDialog
          status={status}
          channel={channel}
          consent={consent}
          onClose={() => setAdding(false)}
        />
      )}
    </section>
  );
}

/**
 * Свій проєкт Google Cloud: як його завести і куди вставити файл.
 *
 * Кроки в консолі Google тут написано поіменно, бо помилитись у них легко, а
 * дізнаватись про помилку доводиться вже на сторінці згоди Google — словами
 * `redirect_uri_mismatch` чи `access_denied`. Без каналу — так додають новий
 * канал одразу через свій проєкт.
 */
export function OwnProjectDialog({
  status,
  channel,
  consent,
  onClose,
}: {
  status: YouTubeStatus;
  channel: YouTubeChannel | null;
  consent: Consent;
  onClose: () => void;
}) {
  const add = useAddClient();
  const [json, setJson] = useState("");
  const [added, setAdded] = useState<AddedClient | null>(null);

  const pick = async (file: File | undefined) => {
    if (file) setJson(await file.text());
  };

  const submit = () =>
    add.mutate(
      { json, channel: channel?.id ?? null },
      {
        onSuccess: (result) => {
          // Адреса повернення в клієнті не та — Google відмовить на своїй
          // сторінці. Кажемо про це тут і лишаємо рішення за людиною.
          if (!result.redirectListed) {
            setAdded(result);
            return;
          }
          consent.follow(result.url, channel?.id ?? null);
          onClose();
        },
      },
    );

  return (
    <Dialog open onOpenChange={(open) => !open && !add.isPending && onClose()}>
      <DialogContent className="max-w-2xl">
        <DialogHeader>
          <DialogTitle>
            {channel ? `Свій проєкт для «${channel.title}»` : "Новий канал через свій проєкт"}
          </DialogTitle>
          <DialogDescription>Своя квота: шість вивантажень на добу лише для цього проєкту</DialogDescription>
        </DialogHeader>

        <ol className="text-muted-foreground grid list-decimal gap-1.5 pl-5 text-sm">
          <li>console.cloud.google.com → новий проєкт під акаунтом каналу</li>
          <li>APIs &amp; Services → Library → YouTube Data API v3 → Enable</li>
          <li>
            OAuth consent screen: External, у Test users — пошта каналу.
            <InfoTip>
              Або одразу In production — тоді згода не протухатиме за сім днів.
            </InfoTip>
          </li>
          <li>
            Credentials → OAuth client ID → Web, redirect URI:{" "}
            <code className="text-foreground font-mono text-xs break-all select-all">
              {status.redirectUri}
            </code>
          </li>
          <li>Download JSON — вставте сюди або оберіть файлом.</li>
        </ol>

        <div className="grid gap-1.5">
          <div className="flex items-center gap-1">
            <Label htmlFor="client-json">client_secret …json</Label>
            <InfoTip>
              Файл лягає в .secrets поруч зі спільним — поза git. Назад сторінка бачить лише id
              клієнта, секрет не повертається ніколи.
            </InfoTip>
          </div>
          <Textarea
            id="client-json"
            className="h-32 font-mono text-xs [field-sizing:fixed]"
            placeholder='{"web":{"client_id":"…","client_secret":"…"}}'
            value={json}
            onChange={(e) => setJson(e.target.value)}
          />
          <input
            type="file"
            accept="application/json,.json"
            className="text-muted-foreground text-xs"
            onChange={(e) => void pick(e.target.files?.[0])}
          />
        </div>

        {added && (
          <Note className="text-warning flex items-center gap-1 text-sm">
            У клієнті немає цього redirect URI — Google відмовить
            <InfoTip>
              Допишіть <code className="break-all">{status.redirectUri}</code> у Credentials і тоді
              відкривайте згоду. Інакше Google відповість redirect_uri_mismatch.
            </InfoTip>
          </Note>
        )}

        <ErrorNote error={add.error} />
        <DialogFooter>
          <Button variant="ghost" disabled={add.isPending} onClick={onClose}>
            Скасувати
          </Button>
          {added ? (
            <Button
              onClick={() => {
                consent.follow(added.url, channel?.id ?? null);
                onClose();
              }}
            >
              Однаково відкрити згоду
            </Button>
          ) : (
            <Button disabled={!json.trim() || add.isPending} onClick={submit}>
              {add.isPending ? "записую…" : "Записати й відкрити згоду"}
            </Button>
          )}
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
