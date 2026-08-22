import type { MusicMode } from "@/shared/api";
import { Button, ErrorNote, Field, Note, Row, SegmentedControl, Select, TextArea, TextInput } from "@/shared/ui";
import { useWorkspace } from "@/shared/model";
import { useTrackPool, useVoices } from "@/entities/catalog";
import { useCreateJob } from "@/entities/job";
import { ModelPicker } from "@/entities/profile";
import { defaultChoice, useDefaults } from "@/entities/settings";
import { STEP_ORDER, STEP_TITLES } from "@/entities/step";
import { useDraft } from "../model/draft-store";

const MUSIC_OPTIONS: { value: MusicMode; label: string }[] = [
  { value: "pick", label: "готовий трек із каталогу" },
  { value: "random", label: "випадковий, що підходить за довжиною" },
  { value: "generate", label: "згенерувати під довжину озвучки" },
];

const MODE_OPTIONS = [
  { value: "auto", label: "авто" },
  { value: "confirm", label: "підтвердити" },
] as const;

export function CreateJobForm() {
  const draft = useDraft();
  const open = useWorkspace((s) => s.open);
  const show = useWorkspace((s) => s.show);
  const { data: defaults } = useDefaults();
  const { data: voices = [] } = useVoices();
  const { data: pool = [] } = useTrackPool();
  const create = useCreateJob();

  // Усе, чого людина не чіпала, показується як є на сервері.
  const fallback = defaultChoice(defaults);
  const model = draft.model ?? fallback.model;
  const effort = draft.effort ?? fallback.effort;
  const voice = draft.voice ?? defaults?.voice ?? voices[0] ?? "";
  const modeOf = (key: (typeof STEP_ORDER)[number]) =>
    draft.modes[key] ?? defaults?.stepModes[key] ?? "auto";

  const submit = () => {
    create.mutate(
      {
        title: draft.title.trim(),
        description: draft.description.trim(),
        refs: draft.refs.split("\n"),
        targetSec: Math.round(draft.minutes * 60),
        voice,
        musicMode: draft.musicMode,
        modes: Object.fromEntries(STEP_ORDER.map((key) => [key, modeOf(key)])) as Record<
          (typeof STEP_ORDER)[number],
          "auto" | "confirm"
        >,
        profiles: Object.fromEntries(
          Object.keys(defaults?.profiles ?? {}).map((key) => [key, { model, effort }]),
        ),
      },
      {
        onSuccess: (detail) => {
          draft.reset();
          open(detail.job.id);
        },
      },
    );
  };

  return (
    <>
      <Field label="Назва">
        <TextInput
          value={draft.title}
          onChange={(e) => draft.patch({ title: e.target.value })}
          placeholder="Best local TTS for storytelling"
        />
      </Field>

      <Field label="Опис — про що воно і який кут">
        <TextArea
          value={draft.description}
          onChange={(e) => draft.patch({ description: e.target.value })}
          placeholder="Порівняння локальних моделей озвучки на довгих текстах: що ламається на сороковій хвилині і чому демо по десять секунд нічого не доводять."
        />
      </Field>

      <Field
        label="Референси — звідки брати факти"
        hint="Одне посилання в рядок. Після посилання можна дописати, що саме звідти взяти. Порожньо — модель пише з пам'яті."
      >
        <TextArea
          value={draft.refs}
          onChange={(e) => draft.patch({ refs: e.target.value })}
          placeholder={
            "https://example.com/benchmark — цифри по VRAM\nhttps://example.com/post — історія з релізом"
          }
          rows={3}
        />
      </Field>

      <Row>
        <Field label="Тривалість, хв" className="grow">
          <TextInput
            type="number"
            min={1}
            max={60}
            value={draft.minutes}
            onChange={(e) => draft.patch({ minutes: Number(e.target.value) })}
          />
        </Field>

        <Field label="Голос" className="grow">
          <Select value={voice} onChange={(e) => draft.patch({ voice: e.target.value })}>
            {voices.length === 0 && <option value={voice}>{voice}</option>}
            {voices.map((v) => (
              <option key={v} value={v}>
                {v}
              </option>
            ))}
          </Select>
        </Field>
      </Row>

      <Field
        label="Музична підкладка"
        hint={
          draft.musicMode === "pick"
            ? pool.length > 0
              ? `${pool.length} відібрано для автовибору`
              : "нічого не відібрано — крок спитає"
            : undefined
        }
      >
        <Select
          value={draft.musicMode}
          onChange={(e) => draft.patch({ musicMode: e.target.value as MusicMode })}
        >
          {MUSIC_OPTIONS.map((option) => (
            <option key={option.value} value={option.value}>
              {option.label}
            </option>
          ))}
        </Select>
      </Field>

      <ModelPicker
        model={model}
        effort={effort}
        efforts={defaults?.efforts ?? []}
        models={defaults?.models ?? []}
        pricedAt={defaults?.pricedAt}
        onChange={(next) => draft.patch(next)}
      />

      <div className="modes">
        <span className="field-label">Режим кроків</span>
        {STEP_ORDER.map((key) => (
          <div className="modes-row" key={key}>
            {/* Два кроки мають власне господарство на диску — підкладки й фони
                мініатюр. Із їхніх назв ведемо в бібліотеки. */}
            {key === "music" || key === "thumb" ? (
              <button
                className="step-link"
                onClick={() => show(key === "music" ? "music" : "thumbs")}
              >
                {STEP_TITLES[key]}
                <span className="step-link-mark">{key === "music" ? "♪" : "▣"}</span>
              </button>
            ) : (
              <span>{STEP_TITLES[key]}</span>
            )}
            <SegmentedControl
              value={modeOf(key)}
              options={MODE_OPTIONS}
              onChange={(mode) => draft.setStepMode(key, mode)}
            />
          </div>
        ))}
      </div>

      <ErrorNote error={create.error} />

      <Button
        block
        className="submit"
        disabled={create.isPending || draft.title.trim().length === 0}
        onClick={submit}
      >
        {create.isPending ? "створюю…" : "Створити"}
      </Button>

      <Note>Тільки озвучка двадцятихвилинного відео — близько 80 хвилин на відеокарті.</Note>
    </>
  );
}
