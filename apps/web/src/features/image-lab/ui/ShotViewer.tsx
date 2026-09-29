import { useEffect, type ReactNode } from "react";
import { ChevronLeftIcon, ChevronRightIcon, ExternalLinkIcon } from "lucide-react";
import { fileUrl, type ImageShot } from "@/shared/api";
import { cn } from "@/shared/lib";
import { Dialog, DialogContent, DialogTitle } from "@/shared/ui";
import { dims, usd } from "./ShotGrid";

/**
 * Кадр на весь екран. Стрілки (і на клавіатурі) гортають сітку, не виходячи
 * назад: порівнюють два майже однакові кадри, дивлячись в одну точку, а не
 * закриваючи й відкриваючи вікно.
 *
 * Поруч — той самий кадр шириною 168 пікселів, як у стрічці телефона. Напис,
 * що читається на весь екран, там часто зникає, і побачити це треба поруч із
 * великим кадром, а не замість нього.
 */
export function ShotViewer({
  shots,
  at,
  onMove,
  onClose,
  actions,
}: {
  shots: ImageShot[];
  at: number;
  onMove: (index: number) => void;
  onClose: () => void;
  /** Дії над кадром: у референси, промпт у поле. */
  actions?: (shot: ImageShot) => ReactNode;
}) {
  const shot = shots[at];
  const go = (step: number) => onMove((at + step + shots.length) % shots.length);

  // Без списку залежностей навмисно: слухач мусить бачити поточний `at`.
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "ArrowLeft") go(-1);
      if (e.key === "ArrowRight") go(1);
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  });

  if (!shot) return null;
  const src = fileUrl(shot.path);

  return (
    <Dialog open onOpenChange={(v) => !v && onClose()}>
      <DialogContent className="w-auto max-w-[min(96vw,1600px)] gap-3 p-3 sm:max-w-[min(96vw,1600px)]">
        <DialogTitle className="sr-only">
          кадр {at + 1} із {shots.length}
        </DialogTitle>
        <div className="relative">
          <img src={src} alt="кадр" className="max-h-[76vh] w-auto rounded-md object-contain" />
          {shots.length > 1 && (
            <>
              <Arrow side="left" onClick={() => go(-1)} />
              <Arrow side="right" onClick={() => go(1)} />
            </>
          )}
        </div>
        <div className="flex flex-wrap items-end justify-between gap-3">
          <div className="grid min-w-0 flex-1 gap-1 text-xs">
            <span className="text-muted-foreground font-mono tabular-nums">
              {[
                `${at + 1} із ${shots.length}`,
                shot.model,
                dims(shot),
                shot.cost !== null ? `$${usd(shot.cost)}` : null,
                shot.library?.length ? `бібліотека: ${shot.library.join(", ")}` : null,
              ]
                .filter(Boolean)
                .join(" · ")}
            </span>
            <p className="line-clamp-2 max-w-[70ch]" title={shot.prompt}>
              {shot.prompt}
            </p>
            <div className="flex flex-wrap items-center gap-2 pt-1">
              {actions?.(shot)}
              <a
                href={src}
                target="_blank"
                rel="noreferrer"
                className="text-muted-foreground hover:text-foreground inline-flex items-center gap-1"
              >
                оригінал <ExternalLinkIcon className="size-3" />
              </a>
            </div>
          </div>
          <img
            style={{ width: 168 }}
            src={`${src}&w=420`}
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
      {side === "left" ? <ChevronLeftIcon className="size-5" /> : <ChevronRightIcon className="size-5" />}
    </button>
  );
}
