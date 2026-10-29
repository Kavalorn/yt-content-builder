import { useState } from "react";
import { LoaderIcon, XIcon } from "lucide-react";
import type { Step } from "@/shared/api";
import { fileUrl } from "@/shared/api";
import { cn } from "@/shared/lib";
import { Badge, InfoTip, Label, Note } from "@/shared/ui";
import { useReplaceLogo } from "@/entities/job";
import {
  HuntBar,
  LogoHunts,
  ReplaceButton,
  ReplaceOverlay,
  useHuntingItems,
  useReplaceDrop,
  type Replacement,
} from "@/features/hunt-logos";
import { artifactsOf, type AssetsArtifacts, type BrandLogo } from "../model/artifacts";
import { ContinueBar } from "./ContinueBar";

/** Тло каналу — на ньому знак і стоятиме в кадрі. */
const CHANNEL_BG = "#1a1e23";

const STATUS: Record<Exclude<BrandLogo["status"], "failed">, { label: string; variant: "default" | "secondary" | "outline" }> = {
  added: { label: "додано", variant: "default" },
  linked: { label: "+ назва", variant: "secondary" },
  exists: { label: "уже був", variant: "outline" },
};

const SOURCE: Record<NonNullable<BrandLogo["source"]>, string> = {
  "simple-icons": "Simple Icons",
  wikidata: "Wikidata",
  site: "сайт бренду",
  claude: "знайшов Claude",
  manual: "свій файл",
};

/** Додані — першими: саме їх людина ще не бачила. */
const ORDER: Record<BrandLogo["status"], number> = { added: 0, linked: 1, exists: 2, failed: 3 };

/**
 * Розкладка ассетів: голос і підкладка лягли в `public/`, а бренди з тексту —
 * у бібліотеку. Видно, чиї знаки додано, чиї вже були й чиї не знайшлись:
 * сцени підуть наступними й візьмуть знаки звідти за згадкою.
 *
 * Знак, що не підійшов (і бренд, чийого знаку не знайшлось), вибирається
 * кліком — і Claude шукає інші; вибраний із них стає на місце старого.
 */
export function AssetsReview({ jobId, step }: { jobId: string; step: Step }) {
  const a = artifactsOf<AssetsArtifacts>(step);
  const [chosen, setChosen] = useState<Set<string>>(new Set());
  const hunting = new Set(useHuntingItems(jobId).map((i) => i.brand));
  const logos = [...(a.logos ?? [])].sort((x, y) => ORDER[x.status] - ORDER[y.status]);
  const shown = logos.filter((l) => l.file);
  const failed = logos.filter((l) => l.status === "failed");
  const count = (status: BrandLogo["status"]) => logos.filter((l) => l.status === status).length;
  const searched = a.logos !== undefined || a.logosError !== undefined;
  // Бренд, якого вже немає у звіті (крок перезапустили), з вибору випадає.
  const picked = [...chosen].filter((name) => logos.some((l) => l.name === name) && !hunting.has(name));

  const toggle = (name: string) =>
    setChosen((was) => {
      const next = new Set(was);
      if (!next.delete(name)) next.add(name);
      return next;
    });

  return (
    <div className="grid gap-3">
      {searched && (
        <div className="grid gap-2">
          <div className="flex flex-wrap items-center gap-x-2 gap-y-1">
            <span className="flex items-center gap-1">
              <Label asChild>
                <span>Логотипи</span>
              </Label>
              <InfoTip>
                <p>
                  Модель читає сценарій і називає бренди, чий знак варто показати поруч із назвою. Того, що вже є в
                  бібліотеці, не шукаємо й не завантажуємо.
                </p>
                <p>
                  Нового шукаємо по черзі: Simple Icons, далі логотип із Wikidata (файл на Commons), далі іконка з сайту
                  бренду. Знайдене лягає в набір «Логотипи» з назвами з тексту — сцени підхоплять його за згадкою.
                </p>
                <p>
                  «+ назва» — знак уже був, але текст називає бренд інакше («G P T» замість OpenAI): до файлу дописано
                  цю назву.
                </p>
                <p>
                  Знак не підійшов — клацніть по ньому (чи по бренду, що не знайшовся) і «шукати інші»: Claude знайде
                  варіанти, а вибраний стане в бібліотеці на місце старого з тими самими назвами.
                </p>
                <p>
                  Або свій: перетягніть на знак файл чи картинку прямо зі сторінки в браузері, або кнопка поруч із
                  назвою. Знак, що стоїть у бренду помилково (C# зі знаком C++), не переписується — бренд дістає
                  окремий файл.
                </p>
              </InfoTip>
            </span>
            {logos.length > 0 && (
              <span className="text-muted-foreground ml-auto text-xs tabular-nums">
                додано {count("added")} · уже були {count("exists") + count("linked")} · не знайшлось {count("failed")}
              </span>
            )}
          </div>

          {a.logosError && <Note className="text-warning text-xs">не шукались: {a.logosError}</Note>}
          {a.logos?.length === 0 && <Note className="text-xs">брендів у тексті немає</Note>}

          {shown.length > 0 && (
            <div className="grid grid-cols-[repeat(auto-fill,minmax(8.5rem,1fr))] gap-2">
              {shown.map((logo) => (
                <LogoTile
                  key={`${logo.name}-${logo.file!.name}`}
                  jobId={jobId}
                  logo={logo}
                  selected={picked.includes(logo.name)}
                  hunting={hunting.has(logo.name)}
                  onToggle={() => toggle(logo.name)}
                />
              ))}
            </div>
          )}

          {failed.length > 0 && (
            <div className="grid gap-1.5">
              {failed.map((logo) => (
                <FailedRow
                  key={logo.name}
                  jobId={jobId}
                  logo={logo}
                  selected={picked.includes(logo.name)}
                  hunting={hunting.has(logo.name)}
                  onToggle={() => toggle(logo.name)}
                />
              ))}
            </div>
          )}

          <HuntBar
            jobId={jobId}
            count={picked.length}
            input={(note) => ({ brands: picked, note })}
            onStarted={() => setChosen(new Set())}
            onClear={() => setChosen(new Set())}
          />
          <LogoHunts jobId={jobId} />
        </div>
      )}

      <ContinueBar jobId={jobId} step={step} note={[a.voiceStatic, a.bedStatic].filter(Boolean).join(" · ")} />
    </div>
  );
}

type TileProps = { jobId: string; logo: BrandLogo; selected: boolean; hunting: boolean; onToggle: () => void };

/** Свій знак для бренду зі звіту: кинутий на плитку чи вибраний кнопкою. */
function useOwnLogo(jobId: string, brand: string) {
  const replace = useReplaceLogo(jobId);
  const put = (r: Replacement) => replace.mutate({ brand, ...r });
  const target = useReplaceDrop(put, replace.isPending);
  return { replace, put, ...target };
}

function LogoTile({ jobId, logo, selected, hunting, onToggle }: TileProps) {
  const own = useOwnLogo(jobId, logo.name);
  const file = logo.file!;
  const status = STATUS[logo.status as keyof typeof STATUS];
  const raster = !file.name.toLowerCase().endsWith(".svg");
  const from = logo.source ? ` · ${SOURCE[logo.source]}` : "";
  const src = `${fileUrl(file.path)}${raster ? "&w=240" : ""}${logo.replacedAt ? `&r=${logo.replacedAt}` : ""}`;
  const error = own.replace.error?.message ?? own.missed;

  return (
    <div className="grid content-start gap-1" {...own.drop}>
      <button
        type="button"
        disabled={hunting}
        aria-pressed={selected}
        onClick={onToggle}
        className={cn(
          "hover:border-primary/60 relative grid aspect-square place-items-center overflow-hidden rounded-md border p-3 transition-colors",
          selected && "border-destructive ring-destructive ring-2",
        )}
        style={{ background: CHANNEL_BG }}
        title={`${file.name}${from}\n${hunting ? "Claude шукає інші" : selected ? "зняти вибір" : "не підходить — вибрати"}`}
      >
        <img
          src={src}
          alt={logo.name}
          className={cn("max-h-full max-w-full object-contain", (selected || hunting) && "opacity-40")}
          loading="lazy"
        />
        {selected && (
          <span className="bg-destructive absolute top-1 right-1 grid size-5 place-items-center rounded-full text-white">
            <XIcon className="size-3.5" />
          </span>
        )}
        {hunting && <LoaderIcon className="text-primary absolute size-5 animate-spin" />}
        <ReplaceOverlay over={own.over} busy={own.replace.isPending} />
      </button>
      <div className="flex min-w-0 items-center gap-1">
        <span className="min-w-0 flex-1 truncate text-xs font-medium" title={`назви в тексті: ${logo.aliases.join(", ")}`}>
          {logo.name}
        </span>
        <Badge variant={status.variant} className="shrink-0">
          {status.label}
        </Badge>
        <ReplaceButton busy={own.replace.isPending} onFile={(f) => own.put({ file: f })} />
      </div>
      {error && <span className="text-destructive text-xs">{error}</span>}
    </div>
  );
}

/** Бренд, чийого знаку не знайшлось: клік — у пошук, свій файл — кинути на рядок чи кнопкою. */
function FailedRow({ jobId, logo, selected, hunting, onToggle }: TileProps) {
  const own = useOwnLogo(jobId, logo.name);
  const error = own.replace.error?.message ?? own.missed;

  return (
    <div
      {...own.drop}
      className={cn(
        "bg-sunken relative flex items-start gap-1 rounded-md border-l-2 border-l-warning p-2 text-xs",
        selected && "ring-primary ring-2",
      )}
    >
      <button
        type="button"
        disabled={hunting}
        aria-pressed={selected}
        title={hunting ? "Claude шукає" : selected ? "зняти вибір" : "вибрати — шукати знак"}
        onClick={onToggle}
        className="flex min-w-0 flex-1 flex-wrap items-baseline gap-x-2 gap-y-0.5 text-left"
      >
        <span className="font-medium">{logo.name}</span>
        <Badge variant="warning">не знайшовся</Badge>
        {hunting && <LoaderIcon className="text-primary size-3.5 animate-spin self-center" />}
        {logo.why && <span className="text-muted-foreground basis-full">{logo.why}</span>}
        {error && <span className="text-destructive basis-full">{error}</span>}
      </button>
      <ReplaceButton busy={own.replace.isPending} onFile={(f) => own.put({ file: f })} />
      <ReplaceOverlay over={own.over} busy={own.replace.isPending} />
    </div>
  );
}
