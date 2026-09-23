"use client";

import { useEffect, useState } from "react";
import { ExternalLinkIcon, PlusIcon } from "lucide-react";
import type { YouTubeChannel } from "@/shared/api";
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
 */
export function ChannelManager() {
  const consent = useConsent();
  const { data: status } = useYouTube(consent.waiting);

  if (!status) return null;

  return (
    <section id="channels" className="grid scroll-mt-24 gap-3">
      <div className="flex flex-wrap items-center gap-3">
        <h3 className="text-base font-semibold">Канали</h3>
        <Note className="text-xs">
          обраний — той, для якого нові відео; уже заведені їдуть на свій канал
        </Note>
        <Button
          className="ml-auto"
          size="sm"
          disabled={!status.configured || consent.busy}
          onClick={() => consent.open()}
        >
          <PlusIcon />
          {consent.waitingFor(null) ? "чекаю згоди…" : "Додати канал"}
        </Button>
      </div>

      <ErrorNote error={consent.error} />

      {!status.configured && (
        <Note>
          Підключати нема чим: покладіть client_secret із Google Cloud у{" "}
          <code className="font-mono">{status.credentialsFile}</code> і додайте{" "}
          <code className="font-mono">{status.redirectUri}</code> в дозволені redirect URI того ж
          клієнта.
        </Note>
      )}

      {status.configured && status.channels.length === 0 && (
        <Note>
          Каналу ще немає. Згода відкриється в сусідній вкладці — оберіть акаунт із потрібним
          каналом.
        </Note>
      )}

      <div className="grid gap-2">
        {status.channels.map((channel) => (
          <ChannelRow
            key={channel.id}
            channel={channel}
            active={channel.id === status.active}
            consent={consent}
          />
        ))}
      </div>

      {status.channels.length > 0 && (
        <Note className="text-xs">
          Кожен новий акаунт, поки застосунок у Google Cloud у режимі Testing, треба дописати в
          Test users (OAuth consent screen → Audience) — інакше Google його не пустить. У тому ж
          режимі згода живе сім днів: щоб не перепідключати канали щотижня, переведіть застосунок у
          In production.
        </Note>
      )}
    </section>
  );
}

function ChannelRow({
  channel,
  active,
  consent,
}: {
  channel: YouTubeChannel;
  active: boolean;
  consent: ReturnType<typeof useConsent>;
}) {
  const pick = useSwitchChannel();
  const refresh = useRefreshChannel();
  const disconnect = useDisconnectChannel();
  const [forgetting, setForgetting] = useState(false);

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
          </div>

          <span className="text-sm">
            {channel.email ?? (
              <span className="text-muted-foreground">
                пошта акаунта невідома — з'явиться після перепідключення
              </span>
            )}
          </span>

          <span className="text-muted-foreground text-xs">
            {channel.jobs} відео
            {channel.connectedAt && ` · згода від ${fmt.stamp(channel.connectedAt)}`}
            {channel.state === "ok" && !channel.canManage && " · без права переносити дату виходу"}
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

      <ContactEmail channel={channel} />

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
      <Label htmlFor={id} className="text-xs">
        Пошта в описі відео («Business Inquiries»)
      </Label>
      <div className="flex flex-wrap items-center gap-2">
        <Input
          id={id}
          type="email"
          className="h-8 max-w-72 text-sm"
          value={value}
          placeholder="порожньо — блоку в описі не буде"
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
      </div>
      {channel.contactInherited && !changed && (
        <Note className="text-xs">
          взята з config.json — так було, поки канал був один; збережіть тут, щоб вона стала
          своєю для каналу
        </Note>
      )}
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
            {channel.jobs > 0
              ? `Його ${channel.jobs} відео перейдуть під обраний канал. `
              : ""}
            Нічого не стирається: ні відео, ні зібрана аналітика. Підключите канал знову — усе
            повернеться до нього.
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
