"use client";

import { useState, type ReactNode } from "react";
import { ExternalLinkIcon } from "lucide-react";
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
 * Сторінка консолі Google — у сусідній вкладці: діалог лишається відкритим.
 * Консоль відкриває її в обраному вгорі проєкті, тому крок 1 і каже його перевірити.
 */
function Console({ path, children }: { path: string; children: ReactNode }) {
  return (
    <a
      className="text-primary inline-flex items-center gap-1 hover:underline"
      href={`https://console.cloud.google.com/${path}`}
      target="_blank"
      rel="noreferrer"
    >
      {children}
      <ExternalLinkIcon className="size-3" />
    </a>
  );
}

/**
 * Свій проєкт Google Cloud: як його завести і куди вставити файл.
 *
 * Кроки в консолі Google тут написано поіменно, з посиланнями на саму сторінку
 * кожного, бо помилитись у них легко, а дізнаватись про помилку доводиться вже
 * на сторінці згоди Google — словами `redirect_uri_mismatch` чи `access_denied`.
 * Що клацати всередині кроку — за ⓘ. Без каналу — так додають новий канал
 * одразу через свій проєкт.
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
      <DialogContent className="sm:max-w-2xl">
        <DialogHeader>
          <DialogTitle>
            {channel ? `Свій проєкт для «${channel.title}»` : "Новий канал через свій проєкт"}
          </DialogTitle>
          <DialogDescription>Своя квота: шість вивантажень на добу лише для цього проєкту</DialogDescription>
        </DialogHeader>

        <ol className="grid list-decimal gap-3 pl-5 text-sm">
          <li>
            <span className="flex flex-wrap items-center gap-x-2 gap-y-1">
              Новий проєкт
              <InfoTip>
                <p>
                  Назва будь-яка. Власником може бути будь-який акаунт Google — не обов&apos;язково
                  той, де канал.
                </p>
                <p>
                  Після створення перевірте, що вгорі консолі обрано саме його: наступні кроки йдуть
                  в обраний проєкт.
                </p>
                <p>Квота — на проєкт: кілька каналів через один проєкт ділять шість вивантажень.</p>
              </InfoTip>
              <Console path="projectcreate">створити</Console>
            </span>
          </li>

          <li className="grid gap-1">
            <span className="flex items-center gap-1">
              Увімкнути API — у кожному Enable
              <InfoTip>
                <p>Data API — вивантаження й публікація: без нього канал не працює.</p>
                <p>
                  Analytics і Reporting — сторінка аналітики: час перегляду, утримання, покази й CTR
                  мініатюр. Їх можна й пізніше — аналітика сама скаже, якого бракує.
                </p>
              </InfoTip>
            </span>
            <span className="flex flex-wrap gap-x-3 gap-y-1">
              <Console path="apis/library/youtube.googleapis.com">YouTube Data API v3</Console>
              <Console path="apis/library/youtubeanalytics.googleapis.com">YouTube Analytics API</Console>
              <Console path="apis/library/youtubereporting.googleapis.com">YouTube Reporting API</Console>
            </span>
          </li>

          <li>
            <span className="flex flex-wrap items-center gap-x-2 gap-y-1">
              Google Auth Platform → Get started, Audience — External
              <InfoTip>
                <p>
                  App name — будь-яка, її видно на сторінці згоди. User support email і Contact
                  information — ваша пошта. Далі погодитись із правилами й Create.
                </p>
                <p>Internal доступний лише організаціям Google Workspace.</p>
              </InfoTip>
              <Console path="auth/overview">відкрити</Console>
            </span>
          </li>

          <li>
            <span className="flex flex-wrap items-center gap-x-2 gap-y-1">
              Test users —
              {channel?.email ? <code className="font-mono text-xs">{channel.email}</code> : "пошта акаунта каналу"}
              <InfoTip>
                <p>
                  У режимі Testing Google пускає лише акаунти з цього списку — інший дістане
                  access_denied. І згода там живе сім днів.
                </p>
                <p>
                  Щоб не перепідключати щотижня — Publish app → In production. Перевірка Google для
                  себе не потрібна: сторінка згоди лише попередить, що застосунок неперевірений.
                </p>
              </InfoTip>
              <Console path="auth/audience">Audience</Console>
            </span>
          </li>

          <li className="grid gap-1">
            <span className="flex flex-wrap items-center gap-x-2 gap-y-1">
              Clients → Create client → Web application
              <Console path="auth/clients/create">створити клієнт</Console>
            </span>
            <span className="flex flex-wrap items-center gap-1">
              Authorized redirect URIs:
              <code className="font-mono text-xs break-all select-all">{status.redirectUri}</code>
              <InfoTip>
                <p>
                  Символ у символ, як тут: той самий порт, http, без скісної риски в кінці. Інша
                  адреса — і Google відповість redirect_uri_mismatch.
                </p>
                <p>Authorized JavaScript origins не потрібні.</p>
                <p>Google попереджає: нові налаштування діють за 5 хвилин — кілька годин.</p>
              </InfoTip>
            </span>
          </li>

          <li>
            <span className="flex items-center gap-1">
              Download JSON — у вікні одразу після Create
              <InfoTip>
                <p>Секрет клієнта Google показує лише в цьому вікні.</p>
                <p>
                  Закрили, не завантаживши, — додайте клієнту новий секрет (Add secret) і вставте
                  сюди {`{"client_id": "…", "client_secret": "…"}`}: цього досить.
                </p>
              </InfoTip>
            </span>
          </li>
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

        <span className="text-muted-foreground flex items-center gap-1 text-sm">
          Далі — згода Google у сусідній вкладці
          <InfoTip>
            <p>
              Оберіть акаунт, у якому канал{channel?.email ? ` — ${channel.email}` : ""}. На
              «Google hasn&apos;t verified this app» — Continue або Advanced → Go to…: застосунок
              ваш.
            </p>
            {!channel && (
              <p>
                Акаунт уже підключеного каналу нового не додасть — Google віддасть той самий канал.
                Канал на бренд-акаунті обирають, коли Google запропонує вибір каналу.
              </p>
            )}
            <p>
              Лишіть усі галочки: без них канал підключиться з позначками «без переносу дати» чи «без
              аналітики».
            </p>
            <p>
              Ця сторінка підхопить згоду сама: канал з&apos;явиться в списку як «свій проєкт №…» і
              дістане теку у відео-аппі. Обраним сам стає лише перший канал; той, що вже є в списку,
              перейде на цей проєкт із тими самими відео.
            </p>
            <p>
              access_denied — пошти немає в Test users. redirect_uri_mismatch — у клієнті не та
              адреса повернення.
            </p>
          </InfoTip>
        </span>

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
