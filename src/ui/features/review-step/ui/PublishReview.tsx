import { useState } from "react";
import type { Job, JobDetail, Privacy, Step, VideoCard } from "@/shared/api";
import { fileUrl } from "@/shared/api";
import { cx, fmt } from "@/shared/lib";
import {
  Alert,
  Button,
  ErrorNote,
  Field,
  Modal,
  Note,
  SegmentedControl,
  Select,
  Stat,
  Stats,
  TextArea,
  TextInput,
} from "@/shared/ui";
import { ChannelBar } from "@/entities/youtube";
import { usePublish, useRetryStep } from "@/entities/job";
import { artifactsOf, type PublishArtifacts } from "../model/artifacts";
import { ContinueBar } from "./ContinueBar";

/**
 * Публікація: спершу видно, що саме поїде, і лише потім є кнопка.
 *
 * Порядок блоків тут і є вимогою. Зверху — канал, відео й мініатюра: те, що
 * людина впізнає очима. Нижче — картка, яку ще можна правити. Приватність
 * стоїть окремим рядком і типово `приватно`: помилитись у цьому полі коштує
 * дорожче, ніж у всіх інших разом, бо публічне відео вже побачили.
 *
 * Кнопка публікації нічого не вантажить сама. Вона виставляє одноразовий дозвіл
 * і повертає задачу в чергу — вантажить крок, з прогресом і можливістю
 * зупинити, як і будь-яка інша довга робота в цьому конвеєрі.
 */

/** Категорії YouTube. Список сталий і той самий для всіх регіонів. */
const CATEGORIES: { id: string; title: string }[] = [
  { id: "28", title: "Наука і технології" },
  { id: "27", title: "Освіта" },
  { id: "22", title: "Люди та блоги" },
  { id: "24", title: "Розваги" },
  { id: "20", title: "Ігри" },
  { id: "26", title: "Як це зробити та стиль" },
  { id: "25", title: "Новини та політика" },
  { id: "10", title: "Музика" },
  { id: "1", title: "Кіно та анімація" },
  { id: "23", title: "Гумор" },
];

const PRIVACY_OPTIONS: { value: Privacy; label: string }[] = [
  { value: "private", label: "Приватно" },
  { value: "unlisted", label: "За посиланням" },
  { value: "public", label: "Публічно" },
];

const PRIVACY_HINTS: Record<Privacy, string> = {
  private: "бачите тільки ви — це типовий вибір, і саме з ним варто дивитись перший раз",
  unlisted: "не з'явиться в пошуку й на каналі, але відкриється кожному, хто має посилання",
  public: "на каналі, у пошуку й у підписників у стрічці — назад це вже не забереш",
};

/** ISO → значення для `datetime-local`, тобто локальний час без зони. */
function toInput(iso: string | null): string {
  if (!iso) return "";
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return "";
  const pad = (n: number) => String(n).padStart(2, "0");
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}T${pad(d.getHours())}:${pad(d.getMinutes())}`;
}

/** Те саме навпаки: браузер віддає локальний час, YouTube хоче ISO. */
function fromInput(value: string): string | null {
  if (!value) return null;
  const at = new Date(value);
  return Number.isNaN(at.getTime()) ? null : at.toISOString();
}

/**
 * З чого починається відкладена публікація: завтра о дванадцятій.
 *
 * Ставити «зараз» безглуздо — такий час одразу стає минулим і не проходить
 * перевірку; ставити порожнє поле означає змусити людину набирати дату з нуля.
 */
function defaultSchedule(): string {
  const at = new Date(Date.now() + 24 * 3600_000);
  at.setHours(12, 0, 0, 0);
  return at.toISOString();
}

export function PublishReview({ job, step }: { job: Job; step: Step }) {
  const a = artifactsOf<PublishArtifacts>(step);
  const publish = usePublish(job.id);
  const retry = useRetryStep(job.id);

  const [draft, setDraft] = useState<VideoCard | null>(a.card ?? null);
  const [tagsText, setTagsText] = useState((a.card?.tags ?? []).join(", "));
  const [asking, setAsking] = useState(false);

  // Відповідь мутації — уже свіжа картка: моделі є що сказати про опис і теги,
  // і поля мають показати саме її відповідь, а не те, що людина бачила до неї.
  const absorb = (detail: JobDetail) => {
    const fresh = detail.steps.find((s) => s.key === "publish");
    const card = (fresh?.artifacts as PublishArtifacts | undefined)?.card;
    if (!card) return;
    setDraft(card);
    setTagsText(card.tags.join(", "));
  };

  if (a.videoId) return <Published job={job} step={step} />;

  if (!draft) {
    return (
      <>
        <ChannelBar />
        <Note>
          Крок ще не збирав картку. {step.error ?? "Запустіть його — і тут буде видно, що поїде на канал."}
        </Note>
      </>
    );
  }

  const send = (
    action: "save" | "describe" | "retitle" | "publish",
    extra?: Partial<VideoCard>,
  ) =>
    publish.mutate(
      {
        ...draft,
        ...extra,
        tags: tagsText
          .split(",")
          .map((t) => t.trim())
          .filter(Boolean),
        action,
      },
      { onSuccess: absorb },
    );

  const set = <K extends keyof VideoCard>(key: K, value: VideoCard[K]) =>
    setDraft({ ...draft, [key]: value });

  const problems = a.problems ?? [];
  const ready = (a.connected ?? false) && problems.length === 0 && Boolean(draft.title.trim());
  const busy = publish.isPending;
  const scheduled = Boolean(draft.publishAt);

  return (
    <div className="continue">
      <ChannelBar />

      {step.status === "failed" && step.error && (
        <Alert title="Публікація не вдалась">{step.error}</Alert>
      )}

      <div className="publish-preview">
        {a.video?.path && (
          <div>
            <video controls preload="metadata" className="player video" src={fileUrl(a.video.path)} />
            <Stats>
              <Stat label="розмір">{fmt.megabytes(a.video.bytes)}</Stat>
              {a.video.durationSec && <Stat label="довжина">{fmt.clock(a.video.durationSec)}</Stat>}
            </Stats>
          </div>
        )}

        <div>
          {a.thumb?.ready && a.thumb.jpg ? (
            <img
              className="publish-thumb"
              src={`${fileUrl(a.thumb.jpg)}&v=${step.finished_at ?? step.started_at ?? 0}`}
              alt="мініатюра"
            />
          ) : (
            <div className="publish-thumb empty">мініатюри немає</div>
          )}
          <Note>
            {a.thumb?.ready
              ? "піде на відео окремим запитом, одразу після вивантаження"
              : "YouTube візьме кадр із відео — краще спершу зробити крок «Мініатюра»"}
          </Note>
        </div>
      </div>

      <Field
        label="Назва на YouTube"
        hint={`${draft.title.length} зі 100 символів`}
      >
        <TextInput
          value={draft.title}
          maxLength={100}
          disabled={busy}
          onChange={(e) => set("title", e.target.value)}
        />
      </Field>

      {(a.titleIdeas?.length ?? 0) > 0 && (
        <div className="chips">
          {a.titleIdeas!.map((idea) => (
            <button
              key={idea}
              className={cx("chip", draft.title === idea && "on")}
              disabled={busy}
              onClick={() => set("title", idea)}
            >
              {idea}
            </button>
          ))}
        </div>
      )}

      <Field
        label="Опис"
        hint={`${draft.description.length} з 5000 · перші два рядки видно під плеєром і в пошуку`}
      >
        <TextArea
          className="publish-description"
          value={draft.description}
          maxLength={5000}
          disabled={busy}
          onChange={(e) => set("description", e.target.value)}
        />
      </Field>

      <Field label="Теги" hint="через кому; разом до 480 символів">
        <TextInput
          value={tagsText}
          disabled={busy}
          placeholder="локальний tts, озвучка, remotion"
          onChange={(e) => setTagsText(e.target.value)}
        />
      </Field>

      <Field label="Хто побачить" hint={PRIVACY_HINTS[draft.privacy]}>
        <SegmentedControl
          value={draft.privacy}
          options={PRIVACY_OPTIONS}
          disabled={busy || scheduled}
          onChange={(privacy) => set("privacy", privacy)}
        />
      </Field>

      {/*
        Відкладений вихід — річ рідкісна, тож поля дати тут за замовчуванням
        немає. Порожній `datetime-local` показує заглушку у форматі браузера
        («mm/dd/yyyy --:-- --»), і вона стирчала на кожній публікації, хоч
        потрібна раз на десять.
      */}
      <label className="tick-row">
        <span className="tick">
          <input
            type="checkbox"
            checked={scheduled}
            disabled={busy}
            onChange={(e) => set("publishAt", e.target.checked ? defaultSchedule() : null)}
          />
        </span>
        Опублікувати пізніше
        <span className="note">
          {scheduled
            ? "до того часу відео лежить приховане — так вимагає YouTube"
            : "зараз вийде одразу після вивантаження"}
        </span>
      </label>

      {scheduled && (
        <Field label="Вийде о" hint="час ваш, місцевий">
          <TextInput
            type="datetime-local"
            value={toInput(draft.publishAt)}
            disabled={busy}
            onChange={(e) => set("publishAt", fromInput(e.target.value))}
          />
        </Field>
      )}

      <label className="tick-row">
        <span className="tick">
          <input
            type="checkbox"
            checked={draft.madeForKids}
            disabled={busy}
            onChange={(e) => set("madeForKids", e.target.checked)}
          />
        </span>
        Це відео для дітей
        <span className="note">вимкне коментарі й персоналізовану рекламу</span>
      </label>

      <Field
        label="Категорія"
        hint="обов'язкове поле YouTube; типове значення береться з config.json"
      >
        <Select
          value={draft.categoryId}
          disabled={busy}
          onChange={(e) => set("categoryId", e.target.value)}
        >
          {CATEGORIES.map((c) => (
            <option key={c.id} value={c.id}>
              {c.title}
            </option>
          ))}
        </Select>
      </Field>

      {problems.length > 0 && (
        <Alert tone="warn" title="Так вивантажити не вийде">
          {problems.join("; ")}
        </Alert>
      )}

      <ErrorNote error={publish.error ?? retry.error} />

      <div className="row">
        <Button
          disabled={busy || !ready}
          title={a.connected ? undefined : "спершу підключіть канал"}
          onClick={() => setAsking(true)}
        >
          Опублікувати
        </Button>
        <Button variant="ghost" disabled={busy} onClick={() => send("save")}>
          Зберегти
        </Button>
      </div>

      {/*
        Дві кнопки, бо це дві різні за наслідками дії. Опис із розділами
        підставляється одразу — його все одно ніхто не пише руками. Назву
        модель лише пропонує: вона стоїть у стрічці поруч із мініатюрою, і
        підміняти її мовчки не можна.
      */}
      <div className="row wand">
        <Button
          variant="ghost"
          disabled={busy}
          title="Клод прочитає сценарій і напише опис із розділами по таймкодах"
          onClick={() => send("describe")}
        >
          {busy && publish.variables?.action === "describe" ? "пишу…" : "✨ Опис і теги"}
        </Button>
        <Button
          variant="quiet"
          disabled={busy}
          title="три варіанти назви — підставляться як підказки під полем"
          onClick={() => send("retitle")}
        >
          {busy && publish.variables?.action === "retitle" ? "думаю…" : "Інші назви"}
        </Button>
      </div>

      {step.status === "failed" && (
        <Button
          variant="quiet"
          size="sm"
          disabled={retry.isPending}
          onClick={() => retry.mutate("publish")}
        >
          Повернутись до перевірки
        </Button>
      )}

      {asking && (
        <Confirm
          card={draft}
          channel={a.channel?.title ?? "канал"}
          thumb={a.thumb?.ready ? a.thumb.jpg : null}
          busy={busy}
          onClose={() => setAsking(false)}
          onConfirm={() => {
            setAsking(false);
            send("publish");
          }}
        />
      )}
    </div>
  );
}

/**
 * Останнє питання перед незворотним.
 *
 * Тут навмисно повторюється те, що вже є на екрані вище: канал, назва,
 * приватність і сама картинка. Людина натискає цю кнопку раз на відео, і саме
 * в цю секунду має побачити не форму, а результат.
 */
function Confirm({
  card,
  channel,
  thumb,
  busy,
  onConfirm,
  onClose,
}: {
  card: VideoCard;
  channel: string;
  thumb: string | null;
  busy: boolean;
  onConfirm: () => void;
  onClose: () => void;
}) {
  const label = PRIVACY_OPTIONS.find((p) => p.value === card.privacy)?.label ?? card.privacy;

  return (
    <Modal title="Публікуємо?" onClose={busy ? () => {} : onClose}>
      {thumb && <img className="publish-thumb" src={fileUrl(thumb)} alt="мініатюра" />}

      <Note>
        На канал <b>{channel}</b> як <b>«{card.title}»</b>.
      </Note>

      {card.publishAt ? (
        <Alert tone="warn">
          Ляже прихованим і вийде {new Date(card.publishAt).toLocaleString("uk-UA")} —
          після цього моменту відео побачать усі.
        </Alert>
      ) : card.privacy === "public" ? (
        <Alert tone="warn">Одразу публічно: на каналі, у пошуку й у стрічці підписників.</Alert>
      ) : (
        <Note>{label} — {PRIVACY_HINTS[card.privacy]}.</Note>
      )}

      <div className="row modal-actions">
        <Button variant="ghost" disabled={busy} onClick={onClose}>
          Скасувати
        </Button>
        <Button disabled={busy} onClick={onConfirm}>
          {busy ? "вивантажую…" : "Так, публікувати"}
        </Button>
      </div>
    </Modal>
  );
}

/** Відео вже на каналі — лишається сказати, де воно й яким його видно. */
function Published({ job, step }: { job: Job; step: Step }) {
  const a = artifactsOf<PublishArtifacts>(step);
  const publish = usePublish(job.id);
  const [asking, setAsking] = useState(false);

  const privacy = (a.privacyStatus ?? a.card?.privacy ?? "private") as Privacy;

  return (
    <div className="continue">
      <div className="published">
        {a.thumb?.jpg && <img className="publish-thumb" src={fileUrl(a.thumb.jpg)} alt="мініатюра" />}
        <div>
          <b>{a.card?.title ?? job.title}</b>
          <Stats>
            <Stat label="статус">
              {PRIVACY_OPTIONS.find((p) => p.value === privacy)?.label ?? privacy}
            </Stat>
            {a.publishedAt && <Stat label="залито">{fmt.time(a.publishedAt)}</Stat>}
            <Stat label="мініатюра">{a.thumbOk ? "своя" : "кадр із відео"}</Stat>
          </Stats>
          <div className="row">
            <a className="link" href={a.url} target="_blank" rel="noreferrer">
              відкрити на YouTube
            </a>
            {a.studioUrl && (
              <a className="link" href={a.studioUrl} target="_blank" rel="noreferrer">
                правити в Studio
              </a>
            )}
          </div>
        </div>
      </div>

      {a.scheduledAt && (
        <Note>Вийде {new Date(a.scheduledAt).toLocaleString("uk-UA")} — доти видно тільки вам.</Note>
      )}

      <Note>
        Обробка на боці YouTube триває ще кілька хвилин після вивантаження: доти відео
        відкривається не в усіх якостях.
      </Note>

      <ErrorNote error={publish.error} />

      {/*
        Крок стоїть у `waiting` — це та сама пауза «після», що й у решти кроків
        із підтвердженням. Тут вона остання в конвеєрі: підтвердження закриває
        не наступний крок, а всю задачу.
      */}
      <ContinueBar jobId={job.id} step={step} label="Готово — закрити задачу" />

      {asking ? (
        <div className="row">
          <Note>Старий запис на каналі не зникне — його треба прибрати руками.</Note>
          <Button
            className="btn-danger"
            disabled={publish.isPending}
            onClick={() => publish.mutate({ action: "again" }, { onSuccess: () => setAsking(false) })}
          >
            Так, залити ще раз
          </Button>
          <Button variant="ghost" disabled={publish.isPending} onClick={() => setAsking(false)}>
            Скасувати
          </Button>
        </div>
      ) : (
        <Button variant="quiet" size="sm" onClick={() => setAsking(true)}>
          Опублікувати ще раз
        </Button>
      )}
    </div>
  );
}
