import type { Job, Step } from "@/shared/api";
import { fileUrl } from "@/shared/api";
import { fmt } from "@/shared/lib";
import { Stat, Stats } from "@/shared/ui";
import { StudioPreview } from "@/features/preview-composition";
import { artifactsOf, type ScenesArtifacts } from "../model/artifacts";
import { ContinueBar } from "./ContinueBar";
import { ScenesFix } from "./ScenesFix";

/**
 * Композиція перед рендером.
 *
 * Кадрів на один більше, ніж актів: останній — усередині кінцівки. Вона не
 * акт, у timeline.csv її немає, і колись саме вона була єдиним шматком відео,
 * який ніхто не бачив до рендеру.
 *
 * Під кадрами — не тільки «Продовжити». Побачити тут кострубате місце й мати
 * єдиним виходом «Переписати все» означало б платити годиною за підпис, що
 * налазить на графік, тож поруч стоїть правка словами.
 */

/** `act-03.png` → «Акт 3», `outro.png` → «Кінцівка»: інакше кадри безіменні. */
function stillLabel(src: string, acts: ScenesArtifacts["acts"]): string {
  const name = src.split(/[\\/]/).pop()?.replace(/\.[a-z]+$/i, "") ?? src;
  const found = /^act-0*(\d+)$/.exec(name);
  if (!found) return name === "outro" ? "Кінцівка" : name;

  const act = Number(found[1]);
  const at = acts?.find((a) => a.act === act)?.start;
  return at === undefined ? `Акт ${act}` : `Акт ${act} · ${fmt.clock(at)}`;
}

export function ScenesReview({ job, step }: { job: Job; step: Step }) {
  const a = artifactsOf<ScenesArtifacts>(step);
  const compositionId = a.compositionId ?? job.composition_id;

  // Правка перезнімає кадри в ті самі файли, тож без мітки часу браузер показав
  // би старі — тобто рівно те місце, яке щойно просили виправити.
  const v = step.finished_at ?? step.started_at ?? 0;

  return (
    <div className="grid gap-4">
      <Stats>
        <Stat label="актів">{a.acts?.length ?? 0}</Stat>
        <Stat label="кадрів">{a.stills?.length ?? 0}</Stat>
      </Stats>

      {(a.stills?.length ?? 0) > 0 && (
        <div className="grid grid-cols-2 gap-2 sm:grid-cols-3 lg:grid-cols-4">
          {a.stills!.map((src) => (
            <figure key={src} className="grid gap-1">
              {/*
                Плитка завширшки з палець — і кадр під неї. Оригінал на два
                мегабайти відкривається за посиланням, коли кадр справді
                розглядають; шістнадцять таких у панелі — це півхвилини
                завантаження заради картинок, які й так видно лише в загальних рисах.
              */}
              <a href={`${fileUrl(src)}&v=${v}`} target="_blank" rel="noreferrer">
                <img
                  src={`${fileUrl(src)}&v=${v}&w=420`}
                  alt=""
                  loading="lazy"
                  decoding="async"
                  className="hover:border-primary/50 w-full rounded-md border transition-colors"
                />
              </a>
              <figcaption className="text-muted-foreground text-xs">
                {stillLabel(src, a.acts)}
              </figcaption>
            </figure>
          ))}
        </div>
      )}

      {compositionId && <StudioPreview compositionId={compositionId} slug={job.slug} />}

      <ScenesFix job={job} step={step} />

      <ContinueBar
        jobId={job.id}
        step={step}
        note="Перегляд вище показує все відео зі звуком. Рендер займе близько години, тож дивитись краще зараз."
      />
    </div>
  );
}
