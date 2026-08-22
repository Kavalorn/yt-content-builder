import { useEffect, useState } from "react";
import { Button, ErrorNote, Note } from "@/shared/ui";
import {
  useConnectYouTube,
  useDisconnectYouTube,
  useRefreshChannel,
  useYouTube,
} from "../api/hooks";

/**
 * Куди саме поїде відео.
 *
 * Каналів у людини буває кілька, і помилка тут не виправляється кнопкою: відео
 * вже на чужому каналі й уже з посиланням. Тому назва каналу стоїть поруч із
 * кнопкою публікації, а не десь у налаштуваннях.
 *
 * Згода проходить у сусідній вкладці, звідки нам ніхто не постукає, тож поки
 * вона відкрита — опитуємо стан; щойно канал підключився, опитування гасне.
 */
export function ChannelBar() {
  const [waiting, setWaiting] = useState(false);
  const { data: status } = useYouTube(waiting);
  const connect = useConnectYouTube();
  const refresh = useRefreshChannel();
  const disconnect = useDisconnectYouTube();

  useEffect(() => {
    if (status?.connected) setWaiting(false);
  }, [status?.connected]);

  if (!status) return <Note>перевіряю підключення…</Note>;

  if (!status.configured) {
    return (
      <div className="channel-bar off">
        <div>
          <b>Канал не налаштовано</b>
          <Note>
            Покладіть client_secret із Google Cloud у <code>{status.credentialsFile}</code> і
            додайте <code>{status.redirectUri}</code> в дозволені redirect URI того ж клієнта.
          </Note>
        </div>
      </div>
    );
  }

  if (!status.connected) {
    return (
      <div className="channel-bar off">
        <div>
          <b>Канал не підключено</b>
          <Note>Згода відкриється в сусідній вкладці — оберіть акаунт із потрібним каналом.</Note>
        </div>
        <Button
          disabled={connect.isPending}
          onClick={() =>
            connect.mutate(undefined, {
              onSuccess: ({ url }) => {
                window.open(url, "_blank", "noopener");
                setWaiting(true);
              },
            })
          }
        >
          {waiting ? "чекаю згоди…" : "Підключити канал"}
        </Button>
        <ErrorNote error={connect.error} />
      </div>
    );
  }

  return (
    <div className="channel-bar">
      <div>
        <b>{status.channel?.title ?? "канал підключено"}</b>
        {status.channel && (
          <a className="link" href={status.channel.url} target="_blank" rel="noreferrer">
            відкрити канал
          </a>
        )}
      </div>
      <Button
        variant="quiet"
        size="sm"
        disabled={refresh.isPending}
        title="перепитати Google, як зараз зветься канал"
        onClick={() => refresh.mutate()}
      >
        Оновити
      </Button>
      <Button
        variant="quiet"
        size="sm"
        disabled={disconnect.isPending}
        onClick={() => disconnect.mutate()}
      >
        Від'єднати
      </Button>
      <ErrorNote error={refresh.error ?? disconnect.error} />
    </div>
  );
}
