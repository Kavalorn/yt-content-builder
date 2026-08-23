import { fmt } from "@/shared/lib";
import { useWorkspace } from "@/shared/model";
import { ErrorNote, Note } from "@/shared/ui";
import { useSaveSettings, useSettings } from "@/entities/settings";

/**
 * Налаштування.
 *
 * Поки тут одна галочка, і головне в ній не сам прапорець, а список під ним.
 * Обіцянка «продовжу, коли ліміт відпустить» нічим не перевіряється, поки не
 * видно, ХТО саме чекає і ДО ЯКОЇ години, — тому список стоїть поруч і
 * оновлюється сам.
 */
export function SettingsPage() {
  const open = useWorkspace((s) => s.open);
  const { data, error } = useSettings();
  const save = useSaveSettings();

  const on = data?.autoResumeOnLimit ?? false;
  const limited = data?.limited ?? [];

  return (
    <>
      <div className="page-head">
        <h2>Налаштування</h2>
      </div>

      <ErrorNote error={error} />
      <ErrorNote error={save.error} />

      <label className="tick-row">
        <span className="tick">
          <input
            type="checkbox"
            checked={on}
            disabled={save.isPending || !data}
            onChange={(e) => save.mutate({ autoResumeOnLimit: e.target.checked })}
          />
        </span>
        Доробляти відео, коли в Клода відновляться ліміти
        <span className="note">
          {on
            ? "спинене відео дороблюється саме — повертатись і натискати не треба"
            : "спинене відео чекатиме, доки не перезапустите його руками"}
        </span>
      </label>

      <Note className="wide-note">
        Ліміт — не поломка, а пауза: за годину-другу він відпускає. Оркестратор не смикає модель
        зайвими запитами, щоб це перевірити — година береться з тексту самої помилки, а якщо її
        там немає, спроби йдуть із паузами 15 хвилин, потім 30, 60 і 2 години. Виклик, що впирається
        в ліміт, не коштує нічого, тож найдешевша перевірка — сама спроба продовжити.
      </Note>

      {limited.length > 0 && (
        <div className="limited">
          <span className="field-label">Чекають на ліміт</span>

          {limited.map((job) => (
            <button
              type="button"
              className="limited-row"
              key={job.id}
              onClick={() => open(job.id)}
              title={job.message ?? undefined}
            >
              <span className="limited-when">
                {job.exhausted ? "спроби вичерпано" : fmt.stamp(job.retryAt)}
              </span>
              <span className="limited-title">{job.title}</span>
              <span className="note">спроба {job.tries}</span>
            </button>
          ))}
        </div>
      )}
    </>
  );
}
