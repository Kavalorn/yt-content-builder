import { useEffect, useState } from "react";
import { ExternalLinkIcon } from "lucide-react";
import { Button, ErrorNote, Note } from "@/shared/ui";
import {
  useConnectYouTube,
  useDisconnectYouTube,
  useRefreshChannel,
  useYouTube,
} from "../api/hooks";
import { QuotaBar } from "./QuotaBar";

/**
 * Куди саме поїде відео.
 *
 * Каналів у людини буває кілька, і помилка тут не виправляється кнопкою: відео
 * вже на чужому каналі й уже з посиланням. Тому назва каналу стоїть поруч із
 * кнопкою публікації, а не десь у налаштуваннях.
 *
 * Згода проходить у сусідній вкладці, звідки нам ніхто не постукає, тож поки
 * вона відкрита — опитуємо стан; щойно канал підключився, опитування гасне.
 *
 * Під назвою каналу — квота Data API: друга річ, яка вирішує, поїде відео
 * сьогодні чи ні. Вона тут саме тому, що ця смужка показується двічі — на
 * дошці задач і в панелі публікації, — і в другому місці стоїть просто над
 * кнопкою, яка ту квоту й витратить.
 *
 * Підключення буває неповним: у згоді, виданій до того, як тут з'явився перенос
 * дати виходу, немає права правити викладене. Вантажити відео такий токен
 * уміє, тож «канал не підключено» тут було б брехнею — але сказати про це
 * треба, і саме тут, поруч із назвою каналу, а не відмовою Google посеред
 * переносу.
 */

const BAR = "flex flex-wrap items-center gap-3 rounded-lg border bg-sunken px-3 py-2.5";

export function ChannelBar() {
  const [waiting, setWaiting] = useState(false);
  const { data: status } = useYouTube(waiting);
  const connect = useConnectYouTube();
  const refresh = useRefreshChannel();
  const disconnect = useDisconnectYouTube();

  // Чекаємо не просто підключення, а повного: після перезгоди сюди повертаються
  // саме по те право, якого бракувало.
  useEffect(() => {
    if (status?.connected && status.canManage) setWaiting(false);
  }, [status?.connected, status?.canManage]);

  const consent = () =>
    connect.mutate(undefined, {
      onSuccess: ({ url }) => {
        window.open(url, "_blank", "noopener");
        setWaiting(true);
      },
    });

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

  if (!status.connected) {
    return (
      <div className={`${BAR} border-warning/40`}>
        <div className="grid gap-1">
          <b className="text-sm">Канал не підключено</b>
          <Note className="text-xs">
            Згода відкриється в сусідній вкладці — оберіть акаунт із потрібним каналом.
          </Note>
        </div>
        <Button className="ml-auto" disabled={connect.isPending} onClick={consent}>
          {waiting ? "чекаю згоди…" : "Підключити канал"}
        </Button>
        <ErrorNote error={connect.error} />
      </div>
    );
  }

  return (
    <div className="grid gap-2">
      {!status.canManage && (
        <div className={`${BAR} border-warning/40`}>
          <div className="grid gap-1">
            <b className="text-sm">Згода без права правити викладене</b>
            <Note className="text-xs">
              Вивантаженню це не заважає, але перенести вихід уже запланованого відео YouTube не
              дасть. Нова згода забере хвилину — канал і токени лишаться ті самі.
            </Note>
          </div>
          <Button
            className="ml-auto"
            variant="outline"
            disabled={connect.isPending}
            onClick={consent}
          >
            {waiting ? "чекаю згоди…" : "Перепідключити"}
          </Button>
          <ErrorNote error={connect.error} />
        </div>
      )}

      <div className={BAR}>
        <div className="flex flex-wrap items-baseline gap-3">
          <b className="text-sm">{status.channel?.title ?? "канал підключено"}</b>
          {status.channel && (
            <a
              className="text-primary inline-flex items-center gap-1 text-xs hover:underline"
              href={status.channel.url}
              target="_blank"
              rel="noreferrer"
            >
              відкрити канал <ExternalLinkIcon className="size-3" />
            </a>
          )}
        </div>

        <Button
          variant="ghost"
          size="sm"
          className="ml-auto"
          disabled={refresh.isPending}
          title="перепитати Google, як зараз зветься канал"
          onClick={() => refresh.mutate()}
        >
          Оновити
        </Button>
        <Button
          variant="ghost"
          size="sm"
          disabled={disconnect.isPending}
          onClick={() => disconnect.mutate()}
        >
          Від'єднати
        </Button>
        <ErrorNote error={refresh.error ?? disconnect.error} />
      </div>

      <QuotaBar />
    </div>
  );
}
