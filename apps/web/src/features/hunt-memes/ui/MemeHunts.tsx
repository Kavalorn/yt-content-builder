import { useState, type ReactNode } from "react";
import { LoaderIcon, SparklesIcon, XIcon } from "lucide-react";
import type { MemeHunt } from "@/shared/api";
import { fmt, useNow } from "@/shared/lib";
import { Badge, Button, ErrorNote, InfoTip, Input } from "@/shared/ui";
import { useDismissMemeHunt, useMemeHunts, useStartMemeHunt } from "@/entities/asset-set";

/** Набір мемів — те саме правило, що й на сервері (`AssetSetRules.isMemeSet`). */
export const isMemeSet = (set: { id: string; name: string }) => set.id === "memes" || /мем|meme/i.test(set.name);

/** Запит Claude — абзац, не бриф; той самий край, що й на сервері. */
const PROMPT_MAX = 800;

/**
 * Пошук мемів за запитом: конкретні («Stonks, Success Kid») чи під емоцію
 * («щось про паніку перед релізом»). Знайдене сервер одразу кладе в набір, тож
 * тут лише запит, хід пошуку й підсумок. Назва доданого — кнопка: показує
 * його в сітці набору, щоб одразу видно, що саме лягло.
 */
export function MemeHunts({ set, onShow }: { set: string; onShow: (label: string) => void }) {
  const { data } = useMemeHunts(set);
  const start = useStartMemeHunt(set);
  const [prompt, setPrompt] = useState("");
  const hunts = data ?? [];
  const running = hunts.some((h) => h.status === "running");
  const ready = Boolean(prompt.trim()) && !running && !start.isPending;

  const go = () => {
    if (ready) start.mutate(prompt.trim(), { onSuccess: () => setPrompt("") });
  };

  return (
    <div className="grid gap-2">
      <div className="flex flex-wrap items-center gap-2">
        <Input
          className="min-w-60 flex-1"
          value={prompt}
          maxLength={PROMPT_MAX}
          disabled={start.isPending}
          placeholder="які меми знайти: Stonks, brainrot, щось про паніку…"
          aria-label="які меми знайти"
          onChange={(e) => setPrompt(e.target.value)}
          onKeyDown={(e) => e.key === "Enter" && go()}
        />
        <span className="flex items-center gap-1">
          <Button disabled={!ready} title={running ? "пошук уже йде" : undefined} onClick={go}>
            {start.isPending ? <LoaderIcon className="animate-spin" /> : <SparklesIcon />}
            Знайти
          </Button>
          <InfoTip>
            <p>
              Claude шукає в мережі шаблони мемів за вашим запитом — назвіть конкретні, опишіть емоцію чи ситуацію
              або попросіть категорію («brainrot меми»), українською теж. Сервер завантажує картинки, перевіряє й
              одразу кладе в набір з назвою, категоріями й емоціями; зайве приберіть кошиком під картинкою.
            </p>
            <p>
              Що вже є в наборі, Claude бачить і вдруге не приносить; категорії й емоції бере з тих, що вже є, і
              нову заводить, лише коли жодна не пасує.
            </p>
          </InfoTip>
        </span>
      </div>
      <ErrorNote error={start.error} />
      {hunts.map((hunt) => (
        <HuntRow key={hunt.id} set={set} hunt={hunt} onShow={onShow} />
      ))}
    </div>
  );
}

function HuntRow({ set, hunt, onShow }: { set: string; hunt: MemeHunt; onShow: (label: string) => void }) {
  const dismiss = useDismissMemeHunt(set);
  const close = (
    <Button
      variant="ghost"
      size="sm"
      title={hunt.status === "running" ? "зупинити" : "закрити"}
      disabled={dismiss.isPending}
      onClick={() => dismiss.mutate(hunt.id)}
    >
      {hunt.status === "running" ? "зупинити" : <XIcon className="size-3.5" />}
    </Button>
  );
  const asked = (
    <span className="text-muted-foreground min-w-0 truncate" title={hunt.prompt}>
      «{hunt.prompt}»
    </span>
  );

  if (hunt.status === "running") return <Running hunt={hunt} asked={asked} close={close} />;

  if (hunt.status === "failed") {
    return (
      <div className="bg-sunken border-l-warning grid gap-1 rounded-md border border-l-2 p-2 text-xs">
        <div className="flex items-center gap-2">
          {asked}
          <Badge variant="warning" className="ml-auto">
            пошук не вдався
          </Badge>
          {close}
        </div>
        {hunt.error && <span className="text-muted-foreground">{hunt.error}</span>}
        <ErrorNote error={dismiss.error} />
      </div>
    );
  }

  return (
    <div className="bg-sunken grid gap-1.5 rounded-md border p-2 text-xs">
      <div className="flex items-center gap-2">
        {asked}
        <span className="ml-auto shrink-0 tabular-nums">додано {hunt.added.length}</span>
        {hunt.skipped.length > 0 && (
          <span className="text-muted-foreground flex shrink-0 items-center gap-1 tabular-nums">
            не взято {hunt.skipped.length}
            <InfoTip>
              <ul className="grid gap-1">
                {hunt.skipped.map((s, i) => (
                  <li key={`${s.label}-${i}`}>
                    <b className="font-medium">{s.label}</b> — {s.why}
                  </li>
                ))}
              </ul>
            </InfoTip>
          </span>
        )}
        {close}
      </div>
      {hunt.added.length > 0 && (
        <div className="flex flex-wrap gap-1.5">
          {hunt.added.map((a) => (
            <Badge key={a.file} asChild variant="secondary" className="cursor-pointer">
              <button type="button" title={[...a.categories, ...a.tags].join(", ")} onClick={() => onShow(a.label)}>
                {a.label}
              </button>
            </Badge>
          ))}
        </div>
      )}
      <ErrorNote error={dismiss.error} />
    </div>
  );
}

function Running({ hunt, asked, close }: { hunt: MemeHunt; asked: ReactNode; close: ReactNode }) {
  const now = useNow(true);
  return (
    <div className="bg-sunken flex items-center gap-2 rounded-md border p-2 text-xs">
      <LoaderIcon className="text-primary size-4 shrink-0 animate-spin" />
      <span className="shrink-0">Claude шукає</span>
      {asked}
      <span className="text-muted-foreground ml-auto shrink-0 tabular-nums">{fmt.stopwatch(now - hunt.startedAt)}</span>
      {close}
    </div>
  );
}
