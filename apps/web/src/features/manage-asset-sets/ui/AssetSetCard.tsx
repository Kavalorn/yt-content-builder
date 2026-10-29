import { useState, type DragEvent } from "react";
import { TrashIcon, UploadIcon } from "lucide-react";
import type { AssetSet, AssetSetInput, AssetTrigger, AssetUse } from "@/shared/api";
import { cn, dataUrlFile, readDrop } from "@/shared/lib";
import {
  Badge,
  Button,
  Card,
  CardAction,
  CardContent,
  CardHeader,
  CardTitle,
  Checkbox,
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  ErrorNote,
  Field,
  FieldRow,
  InfoTip,
  Input,
  Label,
  Note,
  SearchInput,
  Segmented,
  Textarea,
} from "@/shared/ui";
import { useAddAssetFromUrl, useDeleteAssetSet, useUpdateAssetSet, useUploadAsset } from "@/entities/asset-set";
import { HuntBar, isLogoSet, LogoHunts, useHuntingItems } from "@/features/hunt-logos";
import { isMemeSet, MemeHunts } from "@/features/hunt-memes";
import { filterFiles, labelsOf, SEARCH_FROM, type LabelFilter } from "../model/filter";
import { AssetTile } from "./AssetTile";
import { LabelChips } from "./LabelChips";

const NO_LABELS: LabelFilter = { tags: null, categories: null };

const TRIGGERS: { value: AssetTrigger; label: string }[] = [
  { value: "mention", label: "за згадкою" },
  { value: "always", label: "завжди" },
  { value: "never", label: "ніколи" },
];

const ACCEPT = "image/svg+xml,image/png,image/jpeg,image/webp";

const inputOf = (set: AssetSet): AssetSetInput => ({
  name: set.name,
  trigger: set.trigger,
  scenes: set.scenes,
  thumb: set.thumb,
});

const same = (a: AssetSetInput, b: AssetSetInput) => JSON.stringify(a) === JSON.stringify(b);

/**
 * Один набір: назва, коли його файли йдуть, кому з кроків і з якою
 * інструкцією, — і самі файли. Налаштування зберігаються кнопкою (інструкцію
 * пишуть довго, і зберігати кожну літеру нема сенсу), файли й їхні назви —
 * одразу.
 */
export function AssetSetCard({ set }: { set: AssetSet }) {
  const [draft, setDraft] = useState<AssetSetInput>(() => inputOf(set));
  const [asking, setAsking] = useState(false);
  const update = useUpdateAssetSet();
  const upload = useUploadAsset();
  const fromUrl = useAddAssetFromUrl();
  const remove = useDeleteAssetSet();
  const [over, setOver] = useState(false);
  const [missed, setMissed] = useState<string | null>(null);
  const dirty = !same(draft, inputOf(set));
  const busy = upload.isPending || fromUrl.isPending;

  // Знаки брендів, що не підійшли: вибрати кліком — і Claude шукає інші.
  const logos = isLogoSet(set);
  // Меми Claude шукає за запитом і сам кладе в набір.
  const memes = isMemeSet(set);
  const [chosen, setChosen] = useState<Set<string>>(new Set());
  const hunting = new Set(
    useHuntingItems(null)
      .filter((i) => i.set === set.id)
      .map((i) => i.file),
  );
  const picked = set.files.map((f) => f.name).filter((name) => chosen.has(name) && !hunting.has(name));

  // Пошук і фільтр за категорією й емоцією — серед файлів, що вже тут. Поля міток — де вони
  // потрібні: у знаків брендів їх немає, і сотня зайвих полів лише заважала б.
  const [query, setQuery] = useState("");
  const [labels, setLabels] = useState<LabelFilter>(NO_LABELS);
  const categories = labelsOf(set.files, "categories");
  const tags = labelsOf(set.files, "tags");
  const labelled = categories.length + tags.length > 0;
  const tagged = !logos || labelled;
  const searchable = set.files.length >= SEARCH_FROM || labelled;
  const shown = filterFiles(set.files, query, labels);
  const pickLabel = (kind: keyof LabelFilter) => (next: string | null) => setLabels((l) => ({ ...l, [kind]: next }));
  const toggle = (name: string) =>
    setChosen((was) => {
      const next = new Set(was);
      if (!next.delete(name)) next.add(name);
      return next;
    });

  // Файли йдуть по одному й по черзі: відповідь — повний список, і пізніша не має
  // затерти ранішу, що прийшла останньою.
  const send = async (files: File[]) => {
    for (const file of files) await upload.mutateAsync({ id: set.id, file }).catch(() => {});
  };

  // Поки йде завантаження, кидок теж ловиться: інакше браузер відкрив би картинку замість сторінки.
  const onDrop = (e: DragEvent) => {
    e.preventDefault();
    setOver(false);
    if (busy) return;
    const dropped = readDrop(e.dataTransfer);
    upload.reset();
    fromUrl.reset();
    setMissed(dropped ? null : "тут немає картинки");
    if (!dropped) return;
    if ("files" in dropped) void send(dropped.files);
    else if (dropped.url.startsWith("data:")) {
      void dataUrlFile(dropped.url, dropped.name).then(
        (file) => send([file]),
        () => setMissed("картинка не читається"),
      );
    } else fromUrl.mutate({ id: set.id, url: dropped.url, name: dropped.name });
  };

  const use = (key: "scenes" | "thumb", patch: Partial<AssetUse>) =>
    setDraft((d) => ({ ...d, [key]: { ...d[key], ...patch } }));

  return (
    <Card>
      <CardHeader>
        <CardTitle className="flex items-center gap-2">
          {set.name}
          <span className="text-muted-foreground text-xs font-normal">
            {set.files.length} файлів · library/{set.id}
          </span>
        </CardTitle>
        <CardAction>
          <Button variant="ghost" size="sm" title="видалити набір" onClick={() => setAsking(true)}>
            <TrashIcon className="size-4" />
          </Button>
        </CardAction>
      </CardHeader>

      <CardContent className="grid gap-5">
        <FieldRow>
          <Field label="Назва">
            <Input value={draft.name} onChange={(e) => setDraft((d) => ({ ...d, name: e.target.value }))} />
          </Field>
          <Field
            as="div"
            label="Коли йдуть файли"
            info={
              <ul className="grid gap-1">
                <li>
                  <b>За згадкою</b> — лише файли, чию назву знайдено в назві, описі чи сценарії відео. Сцени
                  отримують ще й секунди, на яких назву вимовлено.
                </li>
                <li>
                  <b>Завжди</b> — усі файли набору в кожному відео: знак каналу, еталони стилю.
                </li>
                <li>
                  <b>Ніколи</b> — набір вимкнено: жоден файл не йде ні сценам, ні мініатюрі. Інструкції й
                  файли лишаються.
                </li>
              </ul>
            }
          >
            <Segmented
              value={draft.trigger}
              options={TRIGGERS}
              onChange={(trigger) => setDraft((d) => ({ ...d, trigger }))}
            />
          </Field>
        </FieldRow>

        <div className="grid gap-4 md:grid-cols-2">
          <UseEditor
            id={`${set.id}-scenes`}
            label="Сцени"
            info="Файли копіюються в public/ відео, а промпт сцен отримує їхні шляхи, секунди згадок і цю інструкцію."
            placeholder="як показувати: розмір, місце, коли"
            value={draft.scenes}
            onChange={(patch) => use("scenes", patch)}
          />
          <UseEditor
            id={`${set.id}-thumb`}
            label="Мініатюра"
            info="Файли йдуть референсами після шаблонних, скільки влізе в ліміт моделі; SVG — PNG-копією. Промпт дізнається, котра картинка що, і отримує цю інструкцію."
            placeholder="як ставити в кадр"
            value={draft.thumb}
            onChange={(patch) => use("thumb", patch)}
          />
        </div>

        <div className="flex items-center justify-end gap-2">
          <ErrorNote error={update.error} />
          {dirty && (
            <Button variant="ghost" size="sm" onClick={() => setDraft(inputOf(set))}>
              скасувати
            </Button>
          )}
          <Button
            size="sm"
            disabled={!dirty || update.isPending}
            onClick={() => update.mutate({ id: set.id, ...draft })}
          >
            {update.isPending ? "зберігаю…" : "Зберегти"}
          </Button>
        </div>

        <div className="grid gap-3">
          <div className="flex items-center gap-1 text-sm font-medium">
            Файли
            <InfoTip>
              Під кожним файлом — назви, за якими його впізнають у тексті, через кому. Порожньо — назви з
              імені файлу й заголовка SVG. Пошук без огляду на регістр і пробіли: «OpenAI», «Open AI» й
              озвучкове «Open A I» — одне. Перевірити назви можна в полі «Перевірка» вгорі сторінки.
              <br />
              {tagged && (
                <>
                  Далі — категорії (який це мем: «brainrot», «класика») і емоції через кому: за ними пошук і
                  фільтр над файлами. У пошук назв у тексті відео вони не йдуть.
                  <br />
                </>
              )}
              Файли можна перетягнути в поле — і з диска, і картинку прямо зі сторінки в браузері: її
              забере сервер за адресою.
              <br />
              Свій файл на місце наявного — так само перетягніть його на плитку або кнопка під нею: ім'я й
              назви лишаються.
              {logos && (
                <>
                  <br />
                  Знак не підійшов — клацніть по ньому й «шукати інші»: Claude знайде варіанти, а вибраний стане
                  на місце старого з тими самими назвами.
                </>
              )}
            </InfoTip>
          </div>

          <label
            className={cn(
              "bg-sunken hover:border-primary/50 flex cursor-pointer flex-wrap items-center gap-2 rounded-md border border-dashed p-3 text-sm transition-colors",
              over && "border-primary bg-primary/5",
              busy && "cursor-default opacity-50",
            )}
            onDragOver={(e) => {
              e.preventDefault();
              if (busy) e.dataTransfer.dropEffect = "none";
              else setOver(true);
            }}
            onDragLeave={(e) => {
              if (!e.currentTarget.contains(e.relatedTarget as Node | null)) setOver(false);
            }}
            onDrop={onDrop}
          >
            <input
              type="file"
              className="sr-only"
              multiple
              accept={ACCEPT}
              disabled={busy}
              onChange={(e) => {
                const files = [...(e.target.files ?? [])];
                e.target.value = "";
                upload.reset();
                fromUrl.reset();
                setMissed(null);
                void send(files);
              }}
            />
            <UploadIcon className="text-primary size-4" />
            {busy ? "завантажую…" : "Додати файли"}
            <span className="text-muted-foreground text-xs">svg, png, jpg або webp</span>
          </label>
          <ErrorNote error={upload.error ?? fromUrl.error ?? missed} />

          {/* Над сіткою: під сотнею знаків знайдене довелося б шукати прокруткою. */}
          {logos && <LogoHunts jobId={null} set={set.id} />}

          {/* Назва доданого — у пошук: так видно, що саме лягло в набір. */}
          {memes && (
            <MemeHunts
              set={set.id}
              onShow={(label) => {
                setLabels(NO_LABELS);
                setQuery(label);
              }}
            />
          )}

          {searchable && (
            <div className="grid gap-2">
              <SearchInput
                value={query}
                onChange={setQuery}
                count={shown.length}
                placeholder={labelled ? "назва, категорія чи емоція" : "назва"}
                className={labelled ? "w-64" : undefined}
                aria-label={`пошук у наборі ${set.name}`}
              />
              <LabelChips
                title="категорії"
                labels={categories}
                selected={labels.categories}
                onSelect={pickLabel("categories")}
              />
              <LabelChips title="емоції" labels={tags} selected={labels.tags} onSelect={pickLabel("tags")} />
            </div>
          )}

          {set.files.length === 0 ? (
            <Note>Порожньо — додайте файли</Note>
          ) : shown.length === 0 ? (
            <Note className="flex flex-wrap items-center gap-x-2">
              Нічого не знайдено
              <button
                type="button"
                className="text-primary hover:underline"
                onClick={() => {
                  setQuery("");
                  setLabels(NO_LABELS);
                }}
              >
                показати всі
              </button>
            </Note>
          ) : (
            <div className="grid grid-cols-2 gap-3 sm:grid-cols-4 lg:grid-cols-6">
              {shown.map((file) => (
                <AssetTile
                  key={file.name}
                  setId={set.id}
                  file={file}
                  tagged={tagged}
                  pick={
                    logos
                      ? {
                          selected: picked.includes(file.name),
                          hunting: hunting.has(file.name),
                          onToggle: () => toggle(file.name),
                        }
                      : undefined
                  }
                />
              ))}
            </div>
          )}

          {logos && (
            <HuntBar
              jobId={null}
              count={picked.length}
              input={(note) => ({ files: picked.map((name) => ({ set: set.id, name })), note })}
              onStarted={() => setChosen(new Set())}
              onClear={() => setChosen(new Set())}
            />
          )}
        </div>
      </CardContent>

      {asking && (
        <Dialog open onOpenChange={(open) => !open && !remove.isPending && setAsking(false)}>
          <DialogContent>
            <DialogHeader>
              <DialogTitle>Видалити набір?</DialogTitle>
              <DialogDescription>
                <b className="text-foreground">«{set.name}»</b> зникне разом із файлами ({set.files.length}).
              </DialogDescription>
            </DialogHeader>
            <ErrorNote error={remove.error} />
            <DialogFooter>
              <Button variant="ghost" onClick={() => setAsking(false)} disabled={remove.isPending}>
                скасувати
              </Button>
              <Button variant="destructive" disabled={remove.isPending} onClick={() => remove.mutate(set.id)}>
                {remove.isPending ? "видаляю…" : "видалити"}
              </Button>
            </DialogFooter>
          </DialogContent>
        </Dialog>
      )}
    </Card>
  );
}

function UseEditor({
  id,
  label,
  info,
  placeholder,
  value,
  onChange,
}: {
  id: string;
  label: string;
  info: string;
  placeholder: string;
  value: AssetUse;
  onChange: (patch: Partial<AssetUse>) => void;
}) {
  return (
    <div className="grid content-start gap-2">
      <div className="flex items-center gap-2">
        <Checkbox id={id} checked={value.on} onCheckedChange={(on) => onChange({ on: on === true })} />
        <Label htmlFor={id}>{label}</Label>
        <InfoTip>{info}</InfoTip>
      </div>
      <Textarea
        rows={3}
        value={value.prompt}
        disabled={!value.on}
        placeholder={placeholder}
        aria-label={`інструкція: ${label}`}
        onChange={(e) => onChange({ prompt: e.target.value })}
      />
    </div>
  );
}
