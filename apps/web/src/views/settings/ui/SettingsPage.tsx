import { fmt } from "@/shared/lib";
import { Checkbox, ErrorNote, Label, Note } from "@/shared/ui";
import { useOpenJob } from "@/entities/job";
import { useDefaults, useSaveSettings, useSettings } from "@/entities/settings";
import { ChannelManager } from "@/features/manage-channels";
import { ProviderKeys } from "@/features/provider-keys";
import { DefaultModels } from "@/features/default-models";

/**
 * Налаштування.
 *
 * Згори — канали: скільки їх, котрий обраний, через який акаунт кожен
 * підключено і чи ще діє згода. Це єдине тут, що ламається саме собою (згода
 * протухає), тож і стоїть першим.
 *
 * Далі дві речі, які інакше з'ясовувались би дослідним шляхом. Перша —
 * галочка про ліміти, і головне в ній не сам прапорець, а список під ним: обіцянка
 * «продовжу, коли ліміт відпустить» нічим не перевіряється, поки не видно, ХТО
 * саме чекає і ДО ЯКОЇ години.
 *
 * Друга — моделі: ключі провайдерів і вибір, з яким створюються нові задачі.
 * І те, і те раніше жило у файлах — ключ у `.secrets/`, модель у `config.json`,
 * — і мінялося редактором. Але це рішення, які приймають, дивлячись на рахунок
 * і на те, що вийшло, а не при встановленні.
 */
export function SettingsPage() {
  const open = useOpenJob();
  const { data, error } = useSettings();
  const { data: defaults } = useDefaults();
  const save = useSaveSettings();

  const on = data?.autoResumeOnLimit ?? false;
  const limited = data?.limited ?? [];

  return (
    <div className="grid max-w-3xl gap-5">
      <h2 className="text-lg font-semibold">Налаштування</h2>

      <ErrorNote error={error} />
      <ErrorNote error={save.error} />

      <ChannelManager />

      <label className="flex flex-wrap items-center gap-2 text-sm">
        <Checkbox
          checked={on}
          disabled={save.isPending || !data}
          onCheckedChange={(next) => save.mutate({ autoResumeOnLimit: next === true })}
        />
        Доробляти відео, коли в Клода відновляться ліміти
        <span className="text-muted-foreground text-xs">
          {on
            ? "спинене відео дороблюється саме — повертатись і натискати не треба"
            : "спинене відео чекатиме, доки не перезапустите його руками"}
        </span>
      </label>

      <Note>
        Ліміт — не поломка, а пауза: за годину-другу він відпускає. Оркестратор не смикає модель
        зайвими запитами, щоб це перевірити — година береться з тексту самої помилки, а якщо її там
        немає, спроби йдуть із паузами 15 хвилин, потім 30, 60 і 2 години. Виклик, що впирається в
        ліміт, не коштує нічого, тож найдешевша перевірка — сама спроба продовжити.
      </Note>

      {data && defaults && (
        <ProviderKeys providers={data.providers} models={defaults.models} />
      )}

      {defaults && <DefaultModels />}

      {limited.length > 0 && (
        <div className="grid gap-1.5">
          <Label asChild>
            <span>Чекають на ліміт</span>
          </Label>

          {limited.map((job) => (
            <button
              type="button"
              key={job.id}
              onClick={() => open(job.id)}
              title={job.message ?? undefined}
              className="bg-sunken hover:border-primary/40 flex flex-wrap items-baseline gap-x-3 gap-y-1 rounded-md border p-2.5 text-left text-sm transition-colors"
            >
              <span className="text-warning font-mono text-xs tabular-nums">
                {job.exhausted ? "спроби вичерпано" : fmt.stamp(job.retryAt)}
              </span>
              <span className="min-w-0 flex-1 truncate">{job.title}</span>
              <span className="text-muted-foreground text-xs">спроба {job.tries}</span>
            </button>
          ))}
        </div>
      )}
    </div>
  );
}
