"use client";

import { ExternalLinkIcon, LoaderIcon, RefreshCwIcon } from "lucide-react";
import type { AnalyticsDeep, YouTubeChannel } from "@/shared/api";
import { cn } from "@/shared/lib";
import { Button, ErrorNote, InfoTip, Note } from "@/shared/ui";
import { useChannelSweep } from "@/entities/analytics";
import { useConsent } from "@/entities/youtube";

/**
 * Чого бракує аналітиці — і одна дія, що це виправляє.
 *
 * Причин, чому глибоких чисел немає, кілька, і лікуються вони різним: згода
 * без аналітики — перепідключити канал; API вимкнено в Google Cloud — натиснути
 * там кнопку; історію ще не забирали — забрати. Банер називає саме ту, що
 * зараз, і дає саме ту кнопку, — щоб не доводилось гадати.
 *
 * Лічильники при цьому видно й так: банер стоїть над ними, а не замість них.
 */

/** Сторінки API в консолі. Номер проєкту — якщо відомий: інакше консоль відкриє обраний. */
const library = (api: string, project: string | null) =>
  `https://console.cloud.google.com/apis/library/${api}${project ? `?project=${encodeURIComponent(project)}` : ""}`;

const FRAME = "bg-card grid gap-3 rounded-lg border p-4";

/**
 * Пояснення сервера — реченням: з великої літери й із крапкою.
 *
 * Сервер пише причини так, щоб їх можна було вставити в середину фрази
 * («не оновилась: …»); на початку абзацу така сама причина має виглядати
 * реченням, а не обірваним рядком.
 */
const sentence = (text: string | null, fallback: string): string => {
  const body = (text ?? fallback).trim();
  const capital = body.charAt(0).toUpperCase() + body.slice(1);
  return /[.!?…]$/.test(capital) ? capital : `${capital}.`;
};

export function AnalyticsAccess({ channel, deep }: { channel: YouTubeChannel | null; deep: AnalyticsDeep }) {
  const consent = useConsent();
  const sweep = useChannelSweep();

  if (!channel || channel.state !== "ok") return null;

  const project = channel.client.project;
  const again = (
    <Button variant="outline" size="sm" disabled={sweep.isPending || deep.running} onClick={() => sweep.mutate(channel.id)}>
      <RefreshCwIcon className={cn(sweep.isPending && "animate-spin")} />
      перевірити знову
    </Button>
  );

  if (deep.state === "consent") {
    return (
      <section className={cn(FRAME, "border-primary/40")}>
        <h3 className="flex items-center gap-1 text-base font-semibold">
          Підключіть YouTube Analytics
          <InfoTip>
            Зараз видно лише лічильники — перегляди, лайки, підписників. Час перегляду, утримання,
            звідки приходять глядачі, хто вони й CTR мініатюр Google віддає окремо, за окремою
            згодою каналу.
          </InfoTip>
        </h3>

        <ol className="grid gap-3 text-sm">
          <li className="grid gap-2">
            <span>
              <b className="font-medium">1.</b> Увімкніть два API в Google Cloud:
            </span>
            <span className="flex flex-wrap gap-2">
              <Button asChild variant="outline" size="sm">
                <a href={library("youtubeanalytics.googleapis.com", project)} target="_blank" rel="noreferrer">
                  YouTube Analytics API <ExternalLinkIcon />
                </a>
              </Button>
              <Button asChild variant="outline" size="sm">
                <a href={library("youtubereporting.googleapis.com", project)} target="_blank" rel="noreferrer">
                  YouTube Reporting API <ExternalLinkIcon />
                </a>
              </Button>
            </span>
          </li>
          <li className="grid gap-2">
            <span className="flex flex-wrap items-center gap-x-1">
              <b className="font-medium">2.</b> Перепідключіть канал, лишивши галочку аналітики
              <InfoTip>
                Тим самим акаунтом{channel.email ? ` (${channel.email})` : ""}, з галочкою біля
                перегляду звітів YouTube Analytics. Проєкт Google Cloud — той, через який канал
                підключено. Канал, його відео й історія лишаться ті самі.
              </InfoTip>
            </span>
            <span>
              <Button size="sm" disabled={consent.busy} onClick={() => consent.open(channel.id)}>
                {consent.waitingFor(channel.id) ? "чекаю згоди…" : "Перепідключити канал"}
              </Button>
            </span>
          </li>
        </ol>
        <ErrorNote error={consent.error} />
      </section>
    );
  }

  if (deep.state === "api") {
    return (
      <section className={cn(FRAME, "border-warning/50")}>
        <div className="grid gap-1">
          <h3 className="flex items-center gap-1 text-base font-semibold">
            У Google Cloud вимкнено потрібний API
            <InfoTip>
              Після ввімкнення Google іноді думає кілька хвилин — потім натисніть «перевірити
              знову».
            </InfoTip>
          </h3>
          <Note>{sentence(deep.note, "Google не пускає до аналітики")}</Note>
        </div>
        <span className="flex flex-wrap gap-2">
          {deep.enableUrl && (
            <Button asChild size="sm">
              <a href={deep.enableUrl} target="_blank" rel="noreferrer">
                Увімкнути в Google Cloud <ExternalLinkIcon />
              </a>
            </Button>
          )}
          {again}
        </span>
        <ErrorNote error={sweep.error} />
      </section>
    );
  }

  if (deep.state === "waiting") {
    return (
      <section className={FRAME}>
        {deep.running ? (
          <span className="flex items-center gap-2 text-sm">
            <LoaderIcon className="text-primary size-4 animate-spin" />
            Забираю історію каналу з Google
            {deep.progress && <span className="text-muted-foreground">— {deep.progress}</span>}
          </span>
        ) : (
          <>
            <div className="grid gap-1">
              <h3 className="flex items-center gap-1 text-base font-semibold">
                Доступ до аналітики є
                <InfoTip>
                  Перше завантаження — до хвилини; далі сервер оновлює числа сам, двічі на добу.
                </InfoTip>
              </h3>
              <Note>{sentence(deep.note, "історію ще не забирали")}</Note>
            </div>
            <span>
              <Button size="sm" disabled={sweep.isPending} onClick={() => sweep.mutate(channel.id)}>
                <RefreshCwIcon className={cn(sweep.isPending && "animate-spin")} />
                Забрати зараз
              </Button>
            </span>
          </>
        )}
        <ErrorNote error={sweep.error} />
      </section>
    );
  }

  if (deep.state === "error") {
    return (
      <Note className="text-warning flex flex-wrap items-center gap-x-3 gap-y-1">
        <span>Аналітика не оновилась: {deep.note}. Видно те, що забрали раніше.</span>
        {again}
      </Note>
    );
  }

  /*
   * Дохід — лише каналу, якого позначили монетизованим: іншим грошова галочка
   * на згоді нічого не дасть, і просити її там — зайвий шум.
   */
  if (channel.settings.monetize && deep.revenue.state === "consent") {
    return (
      <section className={cn(FRAME, "border-primary/40")}>
        <h3 className="flex items-center gap-1 text-base font-semibold">
          Підключіть дохід
          <InfoTip>
            Дохід, RPM і CPM Google віддає лише за окремою галочкою на згоді — переглядом грошових
            звітів YouTube Analytics. Перепідключіть канал тим самим акаунтом
            {channel.email ? ` (${channel.email})` : ""}, лишивши її. Решта аналітики лишиться як є.
          </InfoTip>
        </h3>
        <span>
          <Button size="sm" disabled={consent.busy} onClick={() => consent.open(channel.id)}>
            {consent.waitingFor(channel.id) ? "чекаю згоди…" : "Перепідключити канал"}
          </Button>
        </span>
        <ErrorNote error={consent.error} />
      </section>
    );
  }

  if (channel.settings.monetize && (deep.revenue.state === "partner" || deep.revenue.state === "error")) {
    return (
      <Note className="text-warning flex flex-wrap items-center gap-x-3 gap-y-1">
        <span className="flex items-center gap-1">
          Дохід не оновився
          <InfoTip>{sentence(deep.revenue.note, "Google не віддав звіту про дохід")}</InfoTip>
        </span>
        {again}
      </Note>
    );
  }

  // Усе гаразд — але поки йде оновлення, про це варто сказати тихо.
  if (deep.running) {
    return (
      <span className="text-muted-foreground flex items-center gap-2 text-xs">
        <LoaderIcon className="size-3.5 animate-spin" />
        оновлюю аналітику{deep.progress ? ` — ${deep.progress}` : ""}
      </span>
    );
  }

  return null;
}
