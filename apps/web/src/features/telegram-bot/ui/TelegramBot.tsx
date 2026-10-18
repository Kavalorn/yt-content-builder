import { useState } from "react";
import { SendIcon } from "lucide-react";
import { Button, buttonVariants, ConfirmDialog, ErrorNote, InfoTip, Input, Label, Note } from "@/shared/ui";
import { fmt } from "@/shared/lib";
import {
  useRemoveTelegramToken,
  useSaveTelegramToken,
  useTelegram,
  useTelegramLink,
  useTelegramTest,
  useUnlinkTelegram,
} from "../api/hooks";

/**
 * Telegram-бот у налаштуваннях: токен від @BotFather, прив'язка чату
 * посиланням і перевірка зв'язку. Що й коли він шле — за ⓘ.
 */
export function TelegramBot() {
  const { data: state, error } = useTelegram();
  const save = useSaveTelegramToken();
  const remove = useRemoveTelegramToken();
  const link = useTelegramLink();
  const unlink = useUnlinkTelegram();
  const test = useTelegramTest();
  const [token, setToken] = useState("");
  const [editing, setEditing] = useState(false);
  const [asking, setAsking] = useState(false);

  const busy = save.isPending || remove.isPending || link.isPending || unlink.isPending;
  const apply = () => {
    const value = token.trim();
    if (!value) return;
    save.mutate(value, {
      onSuccess: () => {
        setToken("");
        setEditing(false);
      },
    });
  };

  return (
    <div className="grid gap-1.5">
      <div className="flex items-center gap-1">
        <Label asChild>
          <span>Telegram</span>
        </Label>
        <InfoTip>
          <p>
            Бот шле в чат нові пости й статті з дзвіночків у Трендах — кожне окремо, щойно їх приніс обхід, — і
            задачі, що чекають на вас. Під постом — кнопка «українською».
          </p>
          <p>
            Бота створюють у @BotFather командою /newbot — він дасть токен. Потім «прив'язати чат» відкриває
            Telegram: натисніть Start. Посилання одноразове й діє пів години, тож чужий цей бот не підпише.
          </p>
          <p>Токен лежить у .secrets/telegram.json — поза git.</p>
        </InfoTip>
      </div>

      <div className="bg-sunken grid gap-2 rounded-md border p-2.5">
        {!state ? (
          <Note className="text-xs">читаю…</Note>
        ) : (
          <>
            <div className="flex flex-wrap items-baseline gap-x-3 gap-y-1 text-sm">
              <span className={state.chat ? "text-primary" : "text-warning"}>
                {state.chat ? "підключено" : state.bot ? "чат не прив'язано" : "немає бота"}
              </span>
              <span className="min-w-0 flex-1 truncate">
                {state.bot ? `@${state.bot.username}` : "Telegram-бот"}
                {state.chat && <span className="text-muted-foreground"> → {state.chat.title}</span>}
              </span>
              {state.sent.count > 0 && (
                <span
                  className="text-muted-foreground font-mono text-xs tabular-nums"
                  title={state.sent.lastAt ? `останнє ${fmt.stamp(state.sent.lastAt)}` : undefined}
                >
                  надіслано {state.sent.count}
                </span>
              )}
            </div>

            {state.problem && <span className="text-warning text-xs wrap-break-word">{state.problem}</span>}

            {(!state.bot || editing) && (
              <div className="flex flex-wrap items-center gap-2">
                <Input
                  autoFocus={editing}
                  type="password"
                  value={token}
                  disabled={busy}
                  placeholder="токен від @BotFather"
                  className="h-8 max-w-96 font-mono text-xs"
                  onChange={(e) => setToken(e.target.value)}
                  onKeyDown={(e) => e.key === "Enter" && apply()}
                />
                <Button size="sm" disabled={busy || !token.trim()} onClick={apply}>
                  {save.isPending ? "перевіряю…" : "зберегти"}
                </Button>
                {editing && (
                  <Button variant="ghost" size="sm" disabled={busy} onClick={() => setEditing(false)}>
                    скасувати
                  </Button>
                )}
              </div>
            )}

            {state.bot && !editing && (
              <div className="flex flex-wrap items-center gap-2">
                {state.chat ? (
                  <>
                    <Button variant="outline" size="sm" disabled={test.isPending} onClick={() => test.mutate()}>
                      <SendIcon />
                      {test.isPending ? "надсилаю…" : "перевірити"}
                    </Button>
                    {test.isSuccess && <Note className="text-xs">пішло — гляньте в Telegram</Note>}
                    <Button variant="ghost" size="sm" disabled={busy} onClick={() => unlink.mutate()}>
                      відв'язати чат
                    </Button>
                  </>
                ) : state.link ? (
                  <>
                    <a
                      className={buttonVariants({ size: "sm" })}
                      href={state.link.url}
                      target="_blank"
                      rel="noreferrer"
                    >
                      відкрити в Telegram
                    </a>
                    <Note className="text-xs">чекаю на Start · до {fmt.hhmm(state.link.expiresAt)}</Note>
                  </>
                ) : (
                  <Button size="sm" disabled={busy} onClick={() => link.mutate()}>
                    прив'язати чат
                  </Button>
                )}
                <Button variant="ghost" size="sm" disabled={busy} onClick={() => setEditing(true)}>
                  замінити токен
                </Button>
                <Button variant="ghost" size="sm" disabled={busy} onClick={() => setAsking(true)}>
                  прибрати бота
                </Button>
              </div>
            )}
          </>
        )}

        <ErrorNote error={error ?? save.error ?? link.error ?? unlink.error ?? test.error ?? remove.error} />
      </div>

      <ConfirmDialog
        open={asking}
        action="Прибрати"
        busy={remove.isPending}
        error={remove.error}
        onConfirm={() => remove.mutate(undefined, { onSuccess: () => setAsking(false) })}
        onCancel={() => setAsking(false)}
      >
        Токен зникне з .secrets, і бот перестане писати в чат.
      </ConfirmDialog>
    </div>
  );
}
