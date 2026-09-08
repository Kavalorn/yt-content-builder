import { useEffect, useState } from "react";
import { ChevronLeftIcon, ChevronRightIcon } from "lucide-react";
import { fileUrl } from "@/shared/api";
import { cn } from "@/shared/lib";
import { Dialog, DialogContent, DialogTitle, Note } from "@/shared/ui";
import { useThumbBench } from "@/entities/catalog";

/**
 * Кадри прогону: сітка по чотири, кожен відкривається на весь екран.
 *
 * Сітка дрібна навмисно. Вибирають тут не композицію, а текст, і перший прохід —
 * це «де напис узагалі схожий на слово»: на таке питання відповідає ескіз, і
 * дюжина ескізів на екрані відповідає швидше, ніж дюжина великих картинок,
 * через які треба прокручувати.
 *
 * А другий прохід — «чи немає в ньому зайвої літери», і на нього ескіз не
 * відповідає вже ніяк. Тому клік відкриває кадр на весь екран, а стрілки гортають
 * серію не виходячи назад: порівнювати два майже однакові написи, щоразу
 * закриваючи й відкриваючи вікно, неможливо.
 *
 * Кадри дописуються по одному, щойно модель їх віддає, — сітка наповнюється
 * протягом прогону, а не з'являється цілком у кінці.
 */
const seedOf = (file: string) => /bench_(\d+)\.png$/i.exec(file)?.[1] ?? null;

export function ThumbCandidates() {
  const { data: bench } = useThumbBench();
  const candidates = bench?.candidates ?? [];
  const [open, setOpen] = useState<number | null>(null);

  const running = bench?.running ?? false;
  const count = bench?.count ?? 0;
  const pending = running ? Math.max(0, count - candidates.length) : 0;

  if (candidates.length === 0) {
    return (
      <Note>
        {running
          ? "Модель вантажить ваги — перший кадр іде найдовше. Далі вони з'являтимуться тут по одному."
          : "Поки порожньо. Напишіть промпт ліворуч і натисніть «Згенерувати серію»."}
      </Note>
    );
  }

  const version = bench?.finishedAt ?? bench?.startedAt ?? 0;
  const src = (file: string) => `${fileUrl(file)}&v=${version}`;

  return (
    <div className="grid gap-3">
      {/* «N із M» доречне лише поки серія малюється. Після прогону — і тим паче
          для кадрів, дібраних із диска, — знаменник означав би не те: там уже
          не «скільки ще чекати», а просто скільки їх є. */}
      <span className="text-muted-foreground text-xs">
        {running ? `${candidates.length} із ${count}` : `${candidates.length} кадрів`} ·{" "}
        {bench?.width}×{bench?.height}
        {bench?.tokens ? ` · ${bench.tokens} токенів на кадр` : ""}
      </span>

      <div className="grid grid-cols-2 gap-2 sm:grid-cols-3 lg:grid-cols-4">
        {candidates.map((file, i) => (
          <button
            key={file}
            type="button"
            title="відкрити на весь екран"
            onClick={() => setOpen(i)}
            className="hover:border-primary/60 overflow-hidden rounded-md border transition-colors"
          >
            <img src={src(file)} alt={`кадр ${i + 1}`} className="w-full" loading="lazy" />
          </button>
        ))}

        {/* Місця під ще не готові кадри: видно, скількох чекати. */}
        {Array.from({ length: pending }, (_, i) => (
          <div
            key={`pending-${i}`}
            style={{ aspectRatio: `${bench?.width ?? 16} / ${bench?.height ?? 9}` }}
            className="bg-sunken text-muted-foreground flex items-center justify-center rounded-md border border-dashed text-xs"
          >
            малюється
          </div>
        ))}
      </div>

      {open !== null && (
        <Lightbox
          files={candidates}
          at={open}
          src={src}
          onMove={setOpen}
          onClose={() => setOpen(null)}
        />
      )}
    </div>
  );
}

function Lightbox({
  files,
  at,
  src,
  onMove,
  onClose,
}: {
  files: string[];
  at: number;
  src: (file: string) => string;
  onMove: (i: number) => void;
  onClose: () => void;
}) {
  const file = files[at]!;
  const seed = seedOf(file);
  const go = (step: number) => onMove((at + step + files.length) % files.length);

  // Стрілки з клавіатури: гортати серію мишею по кнопках — це рух очима туди й
  // назад, а порівнюють кадри, дивлячись в одну точку.
  //
  // Без списку залежностей навмисно: підписка мусить бачити поточний `at`, а
  // не той, що був на першому малюванні. Перепідписка щоразу тут дешевша за
  // ref-обхід, бо слухач один і знімається тим самим ефектом.
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "ArrowLeft") go(-1);
      if (e.key === "ArrowRight") go(1);
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  });

  return (
    <Dialog open onOpenChange={(v) => !v && onClose()}>
      <DialogContent
        className="w-auto max-w-[min(96vw,1600px)] gap-3 p-3 sm:max-w-[min(96vw,1600px)]"
        showCloseButton={false}
      >
        <DialogTitle className="sr-only">
          кадр {at + 1} із {files.length}
        </DialogTitle>

        <div className="relative">
          <img
            src={src(file)}
            alt={`кадр ${at + 1}`}
            className="max-h-[80vh] w-auto rounded-md object-contain"
          />

          {files.length > 1 && (
            <>
              <Arrow side="left" onClick={() => go(-1)} />
              <Arrow side="right" onClick={() => go(1)} />
            </>
          )}
        </div>

        <div className="flex flex-wrap items-center justify-between gap-3">
          <span className="text-muted-foreground text-xs">
            кадр {at + 1} із {files.length}
            {seed && ` · зерно ${seed}`}
          </span>

          {/* Той самий файл шириною 168 пікселів — як у стрічці телефона. Напис,
              що читається на весь екран, тут часто зникає, і побачити це треба
              поруч із великим кадром, а не замість нього. */}
          <img
            style={{ width: 168 }}
            src={src(file)}
            alt="як у стрічці телефона"
            title="168 px — ширина мініатюри в стрічці телефона"
            className="rounded-xs border"
          />
        </div>
      </DialogContent>
    </Dialog>
  );
}

function Arrow({ side, onClick }: { side: "left" | "right"; onClick: () => void }) {
  return (
    <button
      type="button"
      onClick={onClick}
      aria-label={side === "left" ? "попередній кадр" : "наступний кадр"}
      className={cn(
        "absolute top-1/2 -translate-y-1/2 rounded-full bg-black/60 p-2 text-white transition-colors hover:bg-black/80",
        side === "left" ? "left-2" : "right-2",
      )}
    >
      {side === "left" ? (
        <ChevronLeftIcon className="size-5" />
      ) : (
        <ChevronRightIcon className="size-5" />
      )}
    </button>
  );
}
