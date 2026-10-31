import { useEffect, useState } from "react";
import type { MasteringSettings } from "@/shared/api";
import { Checkbox, ErrorNote, Field, InfoTip, Label, Note, Segmented, Slider } from "@/shared/ui";
import { useMastering, useSetMastering } from "@/entities/enhance";
import {
  BANDS,
  bandLabel,
  DENSITY_OPTIONS,
  limitOf,
  LUFS_OPTIONS,
  PRESETS,
  presetOf,
  SLIDERS,
} from "../model/mastering";

/**
 * Налаштування мастерингу — одні на пісочницю. Повзунок рухається одразу, а на
 * сервер іде, коли його відпустили: тоді «студія» в рядках, де вона звучить,
 * перераховується сама — і чути різницю на тому ж місці.
 */
export function MasteringPanel() {
  const { data } = useMastering();
  const save = useSetMastering();
  const [draft, setDraft] = useState<MasteringSettings | null>(null);

  // Свіжі налаштування з сервера (зокрема від «балансу» в рядку) — у чернетку.
  useEffect(() => {
    if (data) setDraft(data.settings);
  }, [data]);

  if (!draft) return <Note>завантажую…</Note>;

  const commit = (next: MasteringSettings) => {
    setDraft(next);
    save.mutate(next);
  };
  const preset = presetOf(draft);
  const [lo, hi] = limitOf("eq");
  const flat = draft.eq.every((g) => g === 0);

  return (
    <div className="grid gap-4">
      <Field
        as="div"
        label="Пресет"
        meta={preset ? undefined : "свій"}
        info={
          <>
            Точки, з яких починають крутити: від «природного» до «радіо» росте все разом — зріз низу,
            підрізання «коробки», підйом верху, стискання й де-есер. Будь-який повзунок робить набір своїм.
          </>
        }
      >
        <Segmented
          value={preset ?? ""}
          onChange={(id) => commit({ ...PRESETS.find((p) => p.id === id)!.settings, level: draft.level })}
          options={PRESETS.map((p) => ({ value: p.id, label: p.label }))}
        />
      </Field>

      <div className="flex items-center gap-2 text-sm">
        <Checkbox
          id="mastering-level"
          checked={draft.level}
          onCheckedChange={(v) => commit({ ...draft, level: v === true })}
        />
        <Label htmlFor="mastering-level">Вирівнювати гучність фраз</Label>
        <InfoTip>
          Так — «студія» робиться з варіанта «гучність»: кожна фраза дістає одне підсилення з повільного
          тренду, і стрибки між фразами згладжуються. Ні — прямо з результату моделі: ланцюжок «модель →
          студія», а вхід лише статично зводиться до −16 LUFS, на які розраховано компресор, — гучність
          усередині й між фразами лишається як була. Так само й нова модель, замовлена кнопкою в рядку,
          робиться з «гучністю» чи без.
        </InfoTip>
      </div>

      <Field
        as="div"
        label="Еквалайзер"
        meta={
          flat ? undefined : (
            <button
              type="button"
              className="hover:text-foreground underline-offset-2 hover:underline"
              onClick={() => commit({ ...draft, eq: draft.eq.map(() => 0) })}
            >
              рівно
            </button>
          )
        }
        info={
          <>
            Вісім смуг по октаві, ±8 дБ. Крайні — полиці: «100» крутить усе нижче ~120 Гц (гуд і «удари»
            низу), «12,8к» — усе вище 10 кГц (повітря). Решта — дзвони шириною в октаву: 200–400 Гц —
            «бубніння» й «коробка», 3,2–6,4 кГц — розбірливість і присутність. Підрізання стоять до
            компресора, підсилення — після. Кнопка «⚖» у рядку результатів виставляє смуги сама — під звук
            того фрагмента.
          </>
        }
      >
        <div className="grid grid-cols-8 gap-1">
          {BANDS.map((hz, i) => (
            <div key={hz} className="flex flex-col items-center gap-1.5">
              <span className="text-muted-foreground font-mono text-[10px] tabular-nums">
                {draft.eq[i]! > 0 ? "+" : ""}
                {draft.eq[i]}
              </span>
              <Slider
                orientation="vertical"
                className="min-h-28! h-28"
                min={lo}
                max={hi}
                step={0.5}
                value={[draft.eq[i]!]}
                onValueChange={([v]) => setDraft({ ...draft, eq: draft.eq.map((g, j) => (j === i ? (v ?? g) : g)) })}
                onValueCommit={([v]) => commit({ ...draft, eq: draft.eq.map((g, j) => (j === i ? (v ?? g) : g)) })}
                aria-label={`${bandLabel(hz)} Гц`}
              />
              <span className="text-muted-foreground font-mono text-[10px]">{bandLabel(hz)}</span>
            </div>
          ))}
        </div>
      </Field>

      {SLIDERS.map(({ key, label, step, show, info }) => {
        const [min, max] = limitOf(key);
        return (
          <Field key={key} as="div" label={label} info={info} meta={show(draft[key])}>
            <Slider
              min={min}
              max={max}
              step={step}
              value={[draft[key]]}
              onValueChange={([v]) => setDraft({ ...draft, [key]: v ?? draft[key] })}
              onValueCommit={([v]) => commit({ ...draft, [key]: v ?? draft[key] })}
              aria-label={label}
            />
          </Field>
        );
      })}

      <Field
        as="div"
        label="Щільність"
        info={
          <>
            Компресор: стискає гучні склади, тож голос щільніший і рівніший усередині фрази. Мʼяко — 2:1
            від −20 дБFS, середньо — 3:1 від −22, сильно — 4:1 від −24. Атака 10 мс, відпуск 120 мс: тихі
            початки й затухання фраз він не тягне вгору.
          </>
        }
      >
        <Segmented
          value={String(draft.density)}
          onChange={(v) => commit({ ...draft, density: Number(v) as MasteringSettings["density"] })}
          options={DENSITY_OPTIONS}
        />
      </Field>

      <Field
        as="div"
        label="Гучність, LUFS"
        info={
          <>
            −14 — те, до чого YouTube приводить усе сам: тихіше він не підсилить. −16 — із запасом під музику.
            Ціль — не закон: лімітер на −1 дБ має право зрізати з піка не більше 2 дБ. Голос із гострими
            піками тоді вийде тихішим за ціль (у рядку видно, скільки вийшло), зате не перевантаженим — на −14
            ціною 5 дБ лімітера він звучав «пережатим».
          </>
        }
      >
        <Segmented
          value={String(draft.lufs)}
          onChange={(v) => commit({ ...draft, lufs: Number(v) })}
          options={LUFS_OPTIONS}
        />
      </Field>

      <ErrorNote error={save.error} />
    </div>
  );
}
