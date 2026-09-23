import Link from "next/link";
import { ExternalLinkIcon } from "lucide-react";
import type { YouTubeChannel } from "@/shared/api";
import { Button, ErrorNote, Note } from "@/shared/ui";
import { useYouTube } from "../api/hooks";
import { useConsent } from "../model/consent";
import { ChannelLabel, STATE_LABELS } from "./ChannelLabel";
import { QuotaBar } from "./QuotaBar";

/**
 * Куди саме поїде відео.
 *
 * Каналів у людини кілька, і помилка тут не виправляється кнопкою: відео вже
 * на чужому каналі й уже з посиланням. Тому канал — з поштою акаунта — стоїть
 * поруч із кнопкою публікації, а не десь у налаштуваннях.
 *
 * Без `channel` смужка показує обраний канал: так її бачать список задач і
 * розвідка. Панель публікації передає канал самої задачі — він не мусить
 * збігатися з обраним.
 *
 * Під каналом — квота Data API: друга річ, яка вирішує, поїде відео сьогодні
 * чи ні. Квота належить проєкту Google Cloud, а не каналу: спільну ділять усі
 * канали без свого проєкту, тож смужка показує квоту саме проєкту цього каналу.
 *
 * Підключення буває неповним: згода могла протухнути, а в старій може не бути
 * права правити викладене. Сказати про це треба тут, поруч із назвою каналу, а
 * не відмовою Google посеред вивантаження чи переносу.
 */

const BAR = "flex flex-wrap items-center gap-3 rounded-lg border bg-sunken px-3 py-2.5";

export function ChannelBar({ channel: given }: { channel?: YouTubeChannel | null }) {
  const consent = useConsent();
  const { data: status } = useYouTube(consent.waiting);

  if (!status) return <Note>перевіряю підключення…</Note>;

  if (!status.configured) {
    return (
      <div className={`${BAR} border-warning/40`}>
        <div className="grid gap-1">
          <b className="text-sm">Канал не налаштовано</b>
          <Note className="text-xs">
            Покладіть client_secret із Google Cloud у{" "}
            <code className="font-mono">{status.credentialsFile}</code> і додайте{" "}
            <code className="font-mono">{status.redirectUri}</code> в дозволені redirect URI того ж
            клієнта.
          </Note>
        </div>
      </div>
    );
  }

  const channel = given === undefined ? status.channel : given;

  if (!channel) {
    return (
      <div className={`${BAR} border-warning/40`}>
        <div className="grid gap-1">
          <b className="text-sm">Канал не підключено</b>
          <Note className="text-xs">
            Згода відкриється в сусідній вкладці — оберіть акаунт із потрібним каналом.
          </Note>
        </div>
        <Button className="ml-auto" disabled={consent.busy} onClick={() => consent.open()}>
          {consent.waitingFor(null) ? "чекаю згоди…" : "Підключити канал"}
        </Button>
        <ErrorNote error={consent.error} />
      </div>
    );
  }

  const reconnect = (
    <Button
      className="ml-auto"
      variant="outline"
      size="sm"
      disabled={consent.busy}
      title={channel.email ? `Google запропонує ${channel.email}` : undefined}
      onClick={() => consent.open(channel.id)}
    >
      {consent.waitingFor(channel.id) ? "чекаю згоди…" : "Перепідключити"}
    </Button>
  );

  return (
    <div className="grid gap-2">
      {channel.state !== "ok" && (
        <div className={`${BAR} border-warning/40`}>
          <div className="grid gap-1">
            <b className="text-sm">
              «{channel.title}»: {STATE_LABELS[channel.state]}
            </b>
            <Note className="text-xs">
              {channel.state === "off"
                ? "Канал від'єднано — ні вантажити, ні знімати числа з нього зараз нічим."
                : `${channel.problem ?? "Google більше не приймає згоду."} Увійдіть тим самим акаунтом${
                    channel.email ? ` — ${channel.email}` : ""
                  }.`}
            </Note>
          </div>
          {reconnect}
          <ErrorNote error={consent.error} />
        </div>
      )}

      {channel.state === "ok" && !channel.canManage && (
        <div className={`${BAR} border-warning/40`}>
          <div className="grid gap-1">
            <b className="text-sm">Згода без права правити викладене</b>
            <Note className="text-xs">
              Вивантаженню це не заважає, але перенести вихід уже запланованого відео YouTube не
              дасть. Нова згода забере хвилину — канал і його відео лишаться ті самі.
            </Note>
          </div>
          {reconnect}
          <ErrorNote error={consent.error} />
        </div>
      )}

      <div className={BAR}>
        <ChannelLabel channel={channel} />

        <a
          className="text-primary inline-flex items-center gap-1 text-xs hover:underline"
          href={channel.url}
          target="_blank"
          rel="noreferrer"
        >
          відкрити канал <ExternalLinkIcon className="size-3" />
        </a>

        <Link
          href="/settings#channels"
          className="text-muted-foreground hover:text-foreground ml-auto text-xs transition-colors"
        >
          {status.channels.length > 1 ? `канали: ${status.channels.length}` : "керувати каналом"}
        </Link>
      </div>

      <QuotaBar channel={channel.id} />
    </div>
  );
}
