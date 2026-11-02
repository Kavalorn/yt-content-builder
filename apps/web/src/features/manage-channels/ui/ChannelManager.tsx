"use client";

import { useEffect, useState } from "react";
import { ChevronDownIcon, ExternalLinkIcon, PlusIcon } from "lucide-react";
import { YT_CATEGORIES, YT_LANGUAGES, type YouTubeChannel } from "@/shared/api";
import { cn, fmt } from "@/shared/lib";
import {
  Badge,
  Button,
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
} from "@/shared/ui";
import {
  ChannelAvatar,
  STATE_LABELS,
  useChannelContact,
  useConsent,
  useDisconnectChannel,
  useForgetChannel,
  useRefreshChannel,
  useSwitchChannel,
  useYouTube,
} from "@/entities/youtube";
import { ChannelApp } from "./ChannelApp";
import { ChannelProject, OwnProjectDialog } from "./ChannelProject";
import { ChannelSettings } from "./ChannelSettings";

/**
 * Канали в налаштуваннях: додати, перепідключити, від'єднати, прибрати.
 *
 * Пошта акаунта тут — головний рядок після назви, а не дрібниця під нею. На
 * неї дивляться рівно тоді, коли згода протухла і Google питає, яким акаунтом
 * увійти: відповідь має бути в тому ж рядку, що й кнопка «Перепідключити».
 *
 * Поруч — пошта для опису. Це ІНША пошта: та, яку бачать глядачі в блоці
 * «Business Inquiries». Вона своя в кожного каналу, і в новому її немає, доки
 * її не впишуть: пошта одного каналу в описах іншого — листи не тій людині.
 *
 * Під кожним каналом розгортаються його налаштування — усе, що колись було
 * одним рядком `config.json` на всіх: тека у відео-аппі, мова, категорія,
 * приватність, стиль підкладки, ніша й проєкт Google Cloud із квотою.
 * Посилання `/settings?channel=<id>#channels` відкриває їх одразу.
 */
export function ChannelManager() {
  const consent = useConsent();
  const { data: status } = useYouTube(consent.waiting);
  const [ownProject, setOwnProject] = useState(false);
  const [target, setTarget] = useState<string | null>(null);

  // Який канал розгорнути одразу — з адреси. Не `useSearchParams`: той вимагає
  // межі Suspense навколо всієї сторінки заради одного параметра.
  useEffect(() => {
    setTarget(new URLSearchParams(window.location.search).get("channel"));
  }, []);

  if (!status) return null;

  return (
    <section id="channels" className="grid scroll-mt-24 gap-3">
      <div className="flex flex-wrap items-center gap-3">
        <div className="flex items-center gap-1">
          <h3 className="text-base font-semibold">Канали</h3>
          <InfoTip label="Про канали">
            <p>
              Обраний — той, для якого заводяться нові відео. Уже заведені йдуть на свій канал.
            </p>
            <p>
              Згода Google відкривається в сусідній вкладці: оберіть акаунт із потрібним каналом.
            </p>
            <p>
              Поки застосунок у Google Cloud у режимі Testing, кожен акаунт треба дописати в Test
              users (OAuth consent screen → Audience), а згода живе сім днів. Щоб не
              перепідключати щотижня, переведіть застосунок у In production.
            </p>
          </InfoTip>
        </div>
        <Button
          className="ml-auto"
          size="sm"
          disabled={!status.configured || consent.busy}
          onClick={() => consent.open(null, null)}
        >
          <PlusIcon />
          {consent.waitingFor(null) ? "чекаю згоди…" : "Додати канал"}
        </Button>
        <Button
          size="sm"
          variant="ghost"
          title="одразу через власний проєкт Google Cloud — зі своєю квотою"
          onClick={() => setOwnProject(true)}
        >
          через свій проєкт…
        </Button>
      </div>

      {ownProject && (
        <OwnProjectDialog
          status={status}
          channel={null}
          consent={consent}
          onClose={() => setOwnProject(false)}
        />
      )}

      <ErrorNote error={consent.error} />

      {!status.configured && (
        <Note className="text-warning flex items-center gap-1">
          Немає клієнта Google — підключати нема чим
          <InfoTip>
            <p>
              Покладіть client_secret із Google Cloud у{" "}
              <code className="break-all">{status.credentialsFile}</code> і додайте{" "}
              <code className="break-all">{status.redirectUri}</code> у дозволені redirect URI того
              ж клієнта.
            </p>
          </InfoTip>
        </Note>
      )}

      {status.configured && status.channels.length === 0 && <Note>Каналу ще немає.</Note>}

      <div className="grid gap-2">
        {status.channels.map((channel) => (
          <ChannelRow
            key={channel.id}
            channel={channel}
            active={channel.id === status.active}
            consent={consent}
            open={target === channel.id}
          />
        ))}
      </div>

    </section>
  );
}

/** Коротко, чим живе канал, — видно й без розгортання налаштувань. */
function summary(channel: YouTubeChannel): string {
  const language = YT_LANGUAGES.find((l) => l.id === channel.settings.language)?.title ?? channel.settings.language;
  const category =
    YT_CATEGORIES.find((c) => c.id === channel.settings.categoryId)?.title ?? `категорія ${channel.settings.categoryId}`;
  const app = channel.app ? `тека ${channel.app.split(/[\\/]/).pop()}` : "без теки";
  const project = channel.client.own ? `свій проєкт №${channel.client.project}` : "спільний проєкт";
  return [app, language.toLowerCase(), category, project].join(" · ");
}

function ChannelRow({
  channel,
  active,
  consent,
  open: initiallyOpen,
}: {
  channel: YouTubeChannel;
  active: boolean;
  consent: ReturnType<typeof useConsent>;
  open: boolean;
}) {
  const pick = useSwitchChannel();
  const refresh = useRefreshChannel();
  const disconnect = useDisconnectChannel();
  const [forgetting, setForgetting] = useState(false);
  const [open, setOpen] = useState(initiallyOpen);

  // Посилання на цей канал прийшло вже після першого малювання — розгорнути.
  useEffect(() => {
    if (initiallyOpen) setOpen(true);
  }, [initiallyOpen]);

  const error = pick.error ?? refresh.error ?? disconnect.error;

  return (
    <div
      className={cn(
        "bg-sunken grid gap-3 rounded-lg border p-3",
        active && "border-primary/40",
        channel.state === "broken" && "border-warning/50",
      )}
    >
      <div className="flex flex-wrap items-center gap-3">
        <ChannelAvatar channel={channel} size="lg" />

        <div className="grid min-w-0 flex-1 gap-0.5">
          <div className="flex flex-wrap items-center gap-2">
            <b className="truncate text-sm">{channel.title}</b>
            {channel.handle && (
              <span className="text-muted-foreground text-xs">{channel.handle}</span>
            )}
            {active && <Badge variant="secondary">обраний</Badge>}
            {channel.state !== "ok" && (
              <Badge variant={channel.state === "broken" ? "warning" : "outline"}>
                {STATE_LABELS[channel.state]}
              </Badge>
            )}
            {channel.state === "ok" && !channel.canManage && (
              <Badge variant="outline" title="згода без права переносити дату виходу — перепідключіть">
                без переносу дати
              </Badge>
            )}
            {channel.state === "ok" && !channel.canCaption && (
              <Badge variant="outline" title="згода без права на субтитри — перепідключіть, щоб вони лягали з відео">
                без субтитрів
              </Badge>
            )}
            {channel.state === "ok" && !channel.canAnalyze && (
              <Badge variant="outline" title="згода без YouTube Analytics — перепідключіть">
                без аналітики
              </Badge>
            )}
            {channel.state === "ok" && channel.canAnalyze && channel.settings.monetize && !channel.canSeeRevenue && (
              <Badge variant="outline" title="згода без грошових звітів — перепідключіть, щоб бачити дохід">
                без доходу
              </Badge>
            )}
          </div>

          <span className="text-sm">
            {channel.email ?? <span className="text-muted-foreground">пошта акаунта невідома</span>}
          </span>

          <span className="text-muted-foreground text-xs">
            {channel.jobs} відео
            {channel.connectedAt && ` · згода від ${fmt.stamp(channel.connectedAt)}`}
          </span>

          <span className={cn("text-xs", channel.app ? "text-muted-foreground" : "text-warning")}>
            {summary(channel)}
          </span>
        </div>

        <a
          className="text-primary inline-flex items-center gap-1 text-xs hover:underline"
          href={channel.url}
          target="_blank"
          rel="noreferrer"
        >
          на YouTube <ExternalLinkIcon className="size-3" />
        </a>
      </div>

      {channel.state === "broken" && channel.problem && (
        <Note className="text-warning text-xs">{channel.problem}</Note>
      )}

      <div className="flex flex-wrap items-center gap-2">
        {!active && (
          <Button size="sm" variant="secondary" disabled={pick.isPending} onClick={() => pick.mutate(channel.id)}>
            Зробити обраним
          </Button>
        )}

        <Button
          size="sm"
          variant={channel.state === "ok" ? "ghost" : "default"}
          disabled={consent.busy}
          title={channel.email ? `Google запропонує ${channel.email}` : undefined}
          onClick={() => consent.open(channel.id)}
        >
          {consent.waitingFor(channel.id)
            ? "чекаю згоди…"
            : channel.state === "off"
              ? "Підключити знову"
              : "Перепідключити"}
        </Button>

        {channel.state === "ok" && (
          <Button
            size="sm"
            variant="ghost"
            disabled={refresh.isPending}
            title="перепитати Google назву й аватар — одна одиниця квоти"
            onClick={() => refresh.mutate(channel.id)}
          >
            Оновити назву
          </Button>
        )}

        <Button
          size="sm"
          variant={open ? "secondary" : "ghost"}
          aria-expanded={open}
          onClick={() => setOpen(!open)}
        >
          Налаштування
          <ChevronDownIcon className={cn("size-3 transition-transform", open && "rotate-180")} />
        </Button>

        <span className="ml-auto" />

        {channel.state !== "off" ? (
          <Button
            size="sm"
            variant="ghost"
            disabled={disconnect.isPending}
            title="ключі забираються, канал із відео й історією лишається"
            onClick={() => disconnect.mutate(channel.id)}
          >
            Від'єднати
          </Button>
        ) : (
          <Button size="sm" variant="ghost" onClick={() => setForgetting(true)}>
            Прибрати зі списку
          </Button>
        )}
      </div>

      <ErrorNote error={error} />

      {open && (
        <div className="grid gap-5 border-t pt-3">
          <ChannelApp channel={channel} />
          <ChannelSettings channel={channel} />
          <ContactEmail channel={channel} />
          <ChannelProject channel={channel} consent={consent} />
        </div>
      )}

      {forgetting && <ForgetDialog channel={channel} onClose={() => setForgetting(false)} />}
    </div>
  );
}

/**
 * Пошта для «Business Inquiries».
 *
 * Зберігається кнопкою, а не на кожну літеру: вона одразу йде в описи всіх
 * відео каналу, що ще чекають публікації, і проміжне «biz@exam» туди потрапити
 * не повинно.
 */
function ContactEmail({ channel }: { channel: YouTubeChannel }) {
  const save = useChannelContact();
  const saved = channel.contactEmail ?? "";
  const [value, setValue] = useState(saved);

  // Збережене змінилось ззовні (інша вкладка, перше завантаження) — підхопити,
  // якщо тут нічого не набирали.
  useEffect(() => setValue(saved), [saved]);

  const changed = value.trim() !== saved;
  const id = `contact-${channel.id}`;

  return (
    <div className="grid gap-1.5">
      <div className="flex items-center gap-1">
        <Label htmlFor={id} className="text-xs">
          Пошта в описі відео
        </Label>
        <InfoTip>
          <p>
            Блок «Business Inquiries» в описі відео каналу. Порожньо — блоку не буде. Своя в кожного
            каналу, тож листи не підуть не тій людині.
          </p>
          {channel.contactInherited && (
            <p>
              Зараз узята з config.json — так було, поки канал був один. Збережіть, щоб стала своєю.
            </p>
          )}
        </InfoTip>
      </div>
      <div className="flex flex-wrap items-center gap-2">
        <Input
          id={id}
          type="email"
          className="h-8 max-w-72 text-sm"
          value={value}
          placeholder="без пошти"
          onChange={(e) => setValue(e.target.value)}
          onKeyDown={(e) => {
            if (e.key === "Enter" && changed) save.mutate({ id: channel.id, email: value.trim() });
          }}
        />
        {channel.email && value.trim() !== channel.email && (
          <Button size="sm" variant="ghost" onClick={() => setValue(channel.email!)}>
            як в акаунта
          </Button>
        )}
        <Button
          size="sm"
          variant="outline"
          disabled={!changed || save.isPending}
          onClick={() => save.mutate({ id: channel.id, email: value.trim() })}
        >
          {save.isPending ? "зберігаю…" : "Зберегти"}
        </Button>
        {channel.contactInherited && !changed && (
          <span className="text-muted-foreground text-xs">з config.json</span>
        )}
      </div>
      <ErrorNote error={save.error} />
    </div>
  );
}

/**
 * Прибрати зі списку.
 *
 * Питаємо, бо разом із каналом із перемикача зникають і його відео — вони
 * переходять під обраний. Нічого при цьому не стирається, і саме це треба
 * сказати: інакше «прибрати» читається як «видалити все».
 */
function ForgetDialog({ channel, onClose }: { channel: YouTubeChannel; onClose: () => void }) {
  const forget = useForgetChannel();

  return (
    <Dialog open onOpenChange={(open) => !open && !forget.isPending && onClose()}>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>Прибрати «{channel.title}» зі списку?</DialogTitle>
          <DialogDescription>
            {channel.jobs > 0 ? `${channel.jobs} відео перейдуть під обраний канал. ` : ""}
            Нічого не видаляється.
          </DialogDescription>
        </DialogHeader>
        <ErrorNote error={forget.error} />
        <DialogFooter>
          <Button variant="ghost" disabled={forget.isPending} onClick={onClose}>
            Лишити
          </Button>
          <Button
            variant="destructive"
            disabled={forget.isPending}
            onClick={() => forget.mutate(channel.id, { onSuccess: onClose })}
          >
            Прибрати
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
