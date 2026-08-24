import type { MusicMode } from "@/shared/api";
import { fmt } from "@/shared/lib";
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

/**
 * Сценарій має третій режим, якого немає в решти кроків: текст пише не модель,
 * а людина. Технічно це не режим кроку — крок усе одно міряє довжину й може
 * спинитись на підтвердження, — але для того, хто заповнює форму, це один і
 * той самий вибір: «хто це робить». Тому воно тут, а не окремим списком вище:
 * два поруч розташовані перемикачі з різними словами про одне й те саме
 * доводилось би звіряти між собою.
 */
const SCRIPT_MODE_OPTIONS = [...MODE_OPTIONS, { value: "manual", label: "вручну" }] as const;

type ScriptChoice = (typeof SCRIPT_MODE_OPTIONS)[number]["value"];

/**
 * Темп озвучки qwen3-tts — той самий, з якого рахує промпт сценарію
 * (`CHARS_PER_SEC` у `src/prompts/script.ts`). Тут він потрібен, щоб сказати
 * довжину вставленого тексту одразу, а не після кроку: точний замір робить
 * чанкер, але порядок хвилин видно й так.
 */
const CHARS_PER_SEC = 17.5;

/** Блоки сценарію — те, що чанкер поріже на акти; межа рядків із `---`. */
const blocksOf = (text: string) =>
  text
    .split(/^[ \t]*-{3,}[ \t]*$/m)
    .map((b) => b.trim())
    .filter(Boolean);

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

  // Ручний текст робить опис і джерела зайвими: писати нема чого й нема кому.
  const manual = draft.scriptMode === "manual";
  const script = draft.scriptText.trim();
  const blocks = manual ? blocksOf(draft.scriptText) : [];
  const longest = blocks.reduce((max, b) => Math.max(max, b.length), 0);

  const submit = () => {
    create.mutate(
      {
        title: draft.title.trim(),
        description: manual ? "" : draft.description.trim(),
        refs: manual ? [] : draft.refs.split("\n"),
        scriptMode: draft.scriptMode,
        scriptText: manual ? script : "",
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

      {manual && (
        <Field
          label="Текст для озвучки"
          hint={
            script
              ? `${script.length} символів ≈ ${fmt.clock(script.length / CHARS_PER_SEC)} озвучки · ` +
                `${blocks.length} блок(ів)` +
                (longest > 3150
                  ? ` · найдовший ${longest} символів — чанкер поділить його навпіл, ` +
                    "і акт відео вже не збігатиметься з блоком"
                  : "")
              : "Абзаци як є; рядок із --- ділить текст на блоки, а блок стає актом відео."
          }
        >
          <TextArea
            value={draft.scriptText}
            onChange={(e) => draft.patch({ scriptText: e.target.value })}
            placeholder={"Перший блок тексту.\n\n---\n\nДругий блок."}
            rows={10}
          />
        </Field>
      )}

      <Field
        label="Опис — про що воно і який кут"
        className={manual ? "off" : undefined}
        hint={manual ? "не потрібен: текст уже написаний" : undefined}
      >
        <TextArea
          value={manual ? "" : draft.description}
          disabled={manual}
          onChange={(e) => draft.patch({ description: e.target.value })}
          placeholder="Порівняння локальних моделей озвучки на довгих текстах: що ламається на сороковій хвилині і чому демо по десять секунд нічого не доводять."
        />
      </Field>

      <Field
        label="Референси — звідки брати факти"
        className={manual ? "off" : undefined}
        hint={
          manual
            ? "не потрібні: фактів моделі ніхто не замовляє"
            : "Одне посилання в рядок. Після посилання можна дописати, що саме звідти взяти. Порожньо — модель пише з пам'яті."
        }
      >
        <TextArea
          value={manual ? "" : draft.refs}
          disabled={manual}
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
            {key === "script" ? (
              <SegmentedControl<ScriptChoice>
                value={manual ? "manual" : modeOf("script")}
                options={SCRIPT_MODE_OPTIONS}
                onChange={(choice) => {
                  // Режим самого кроку при переході на «вручну» не чіпаємо: з
                  // нього ще вертатись, і повертатись треба туди ж, звідки пішли.
                  if (choice === "manual") return draft.patch({ scriptMode: "manual" });
                  draft.patch({ scriptMode: "write" });
                  draft.setStepMode("script", choice);
                }}
              />
            ) : (
              <SegmentedControl
                value={modeOf(key)}
                options={MODE_OPTIONS}
                onChange={(mode) => draft.setStepMode(key, mode)}
              />
            )}
          </div>
        ))}
      </div>

      <ErrorNote error={create.error} />

      <Button
        block
        className="submit"
        disabled={create.isPending || draft.title.trim().length === 0 || (manual && !script)}
        onClick={submit}
      >
        {create.isPending ? "створюю…" : "Створити"}
      </Button>

      <Note>Тільки озвучка двадцятихвилинного відео — близько 80 хвилин на відеокарті.</Note>
    </>
  );
}
