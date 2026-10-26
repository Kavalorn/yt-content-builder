import Link from "next/link";
import type { Step } from "@/shared/api";
import { fileUrl } from "@/shared/api";
import { Badge, InfoTip, Label, Note } from "@/shared/ui";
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
};

/** Додані — першими: саме їх людина ще не бачила. */
const ORDER: Record<BrandLogo["status"], number> = { added: 0, linked: 1, exists: 2, failed: 3 };

/**
 * Розкладка ассетів: голос і підкладка лягли в `public/`, а бренди з тексту —
 * у бібліотеку. Видно, чиї знаки додано, чиї вже були й чиї не знайшлись:
 * сцени підуть наступними й візьмуть знаки звідти за згадкою.
 */
export function AssetsReview({ jobId, step }: { jobId: string; step: Step }) {
  const a = artifactsOf<AssetsArtifacts>(step);
  const logos = [...(a.logos ?? [])].sort((x, y) => ORDER[x.status] - ORDER[y.status]);
  const shown = logos.filter((l) => l.file);
  const failed = logos.filter((l) => l.status === "failed");
  const count = (status: BrandLogo["status"]) => logos.filter((l) => l.status === status).length;
  const searched = a.logos !== undefined || a.logosError !== undefined;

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
                <LogoTile key={`${logo.name}-${logo.file!.name}`} logo={logo} />
              ))}
            </div>
          )}

          {failed.length > 0 && (
            <div className="grid gap-1.5">
              {failed.map((logo) => (
                <div
                  key={logo.name}
                  className="bg-sunken flex flex-wrap items-baseline gap-x-2 gap-y-0.5 rounded-md border-l-2 border-l-warning p-2 text-xs"
                >
                  <span className="font-medium">{logo.name}</span>
                  <Badge variant="warning">не знайшовся</Badge>
                  {logo.why && <span className="text-muted-foreground basis-full">{logo.why}</span>}
                </div>
              ))}
              <Link href="/library" className="text-primary w-fit text-xs hover:underline">
                додати в бібліотеку вручну
              </Link>
            </div>
          )}
        </div>
      )}

      <ContinueBar jobId={jobId} step={step} note={[a.voiceStatic, a.bedStatic].filter(Boolean).join(" · ")} />
    </div>
  );
}

function LogoTile({ logo }: { logo: BrandLogo }) {
  const file = logo.file!;
  const status = STATUS[logo.status as keyof typeof STATUS];
  const raster = !file.name.toLowerCase().endsWith(".svg");
  const from = logo.source ? ` · ${SOURCE[logo.source]}` : "";

  return (
    <div className="grid content-start gap-1">
      <div
        className="grid aspect-square place-items-center overflow-hidden rounded-md border p-3"
        style={{ background: CHANNEL_BG }}
        title={`${file.name}${from}`}
      >
        <img
          src={raster ? `${fileUrl(file.path)}&w=240` : fileUrl(file.path)}
          alt={logo.name}
          className="max-h-full max-w-full object-contain"
          loading="lazy"
        />
      </div>
      <div className="flex min-w-0 items-center gap-1">
        <span className="min-w-0 flex-1 truncate text-xs font-medium" title={`назви в тексті: ${logo.aliases.join(", ")}`}>
          {logo.name}
        </span>
        <Badge variant={status.variant} className="shrink-0">
          {status.label}
        </Badge>
      </div>
    </div>
  );
}
