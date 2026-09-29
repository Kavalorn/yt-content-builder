import { useState, type DragEvent } from "react";
import { TrashIcon, UploadIcon } from "lucide-react";
import type { AssetSet, AssetSetInput, AssetTrigger, AssetUse } from "@/shared/api";
import { cn } from "@/shared/lib";
import {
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
  Segmented,
  Textarea,
} from "@/shared/ui";
import { useAddAssetFromUrl, useDeleteAssetSet, useUpdateAssetSet, useUploadAsset } from "@/entities/asset-set";
import { dataUrlFile, readDrop } from "../model/dropped";
import { AssetTile } from "./AssetTile";

const TRIGGERS: { value: AssetTrigger; label: string }[] = [
  { value: "mention", label: "за згадкою" },
  { value: "always", label: "завжди" },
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
              Файли можна перетягнути в поле — і з диска, і картинку прямо зі сторінки в браузері: її
              забере сервер за адресою.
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

          {set.files.length === 0 ? (
            <Note>Порожньо — додайте файли</Note>
          ) : (
            <div className="grid grid-cols-2 gap-3 sm:grid-cols-4 lg:grid-cols-6">
              {set.files.map((file) => (
                <AssetTile key={file.name} setId={set.id} file={file} />
              ))}
            </div>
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
