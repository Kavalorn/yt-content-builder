import { useEffect, useId, useState } from "react";
import { PlusIcon } from "lucide-react";
import { Badge, Button, ErrorNote, Input, Note, TabPanel, Tabs, Textarea, useTabEnter } from "@/shared/ui";
import { useAssetSets, useCreateAssetSet, useProbeAssets } from "@/entities/asset-set";
import { AssetSetCard } from "./AssetSetCard";

/**
 * Відкритий набір — в адресі (`/library?set=memes`): оновлена сторінка й
 * посилання відкривають той самий. З адреси — після монтування, як на
 * аналітиці: `useSearchParams` вимагав би межі Suspense заради одного поля.
 */
function useOpenSet(): [string | null, (id: string) => void] {
  const [open, setOpen] = useState<string | null>(null);

  useEffect(() => {
    setOpen(new URLSearchParams(window.location.search).get("set"));
  }, []);

  const change = (id: string) => {
    setOpen(id);
    const url = new URL(window.location.href);
    url.searchParams.set("set", id);
    window.history.replaceState(window.history.state, "", url);
  };

  return [open, change];
}

/**
 * Набори бібліотеки — вкладками, видно один: під сотнею знаків брендів
 * наступний набір доводилось шукати прокруткою. Новий набір відкривається
 * одразу й одразу підкладається обом крокам: його заводять, щоб ним
 * користуватись. Тека, яку поклали в бібліотеку руками, — навпаки, вимкнена,
 * поки її не ввімкнуть тут.
 */
export function AssetSets() {
  const id = useId();
  const { data: sets = [], isPending } = useAssetSets();
  const create = useCreateAssetSet();
  const [name, setName] = useState("");
  const [open, setOpen] = useOpenSet();

  // Набору з адреси вже немає (видалили) — перший.
  const current = sets.find((s) => s.id === open) ?? sets[0];
  const enter = useTabEnter(
    current?.id ?? "",
    sets.map((s) => s.id),
  );

  const add = () => {
    const clean = name.trim();
    if (!clean) return;
    create.mutate(
      { name: clean, trigger: "mention", scenes: { on: true, prompt: "" }, thumb: { on: true, prompt: "" } },
      {
        onSuccess: (next) => {
          setName("");
          const added = next.find((s) => !sets.some((old) => old.id === s.id));
          if (added) setOpen(added.id);
        },
      },
    );
  };

  return (
    <div className="grid gap-4">
      <div className="flex flex-wrap items-center gap-x-4 gap-y-2">
        {current && (
          <Tabs
            id={id}
            value={current.id}
            options={sets.map((s) => ({ value: s.id, label: `${s.name} · ${s.files.length}` }))}
            onChange={setOpen}
            label="Набори"
            className="flex-wrap"
          />
        )}
        <form
          className="ml-auto flex items-center gap-2"
          onSubmit={(e) => {
            e.preventDefault();
            add();
          }}
        >
          <Input
            className="w-48"
            value={name}
            placeholder="назва нового набору"
            aria-label="назва нового набору"
            onChange={(e) => setName(e.target.value)}
          />
          <Button type="submit" size="sm" disabled={!name.trim() || create.isPending}>
            <PlusIcon />
            набір
          </Button>
        </form>
      </div>
      <ErrorNote error={create.error} />

      {isPending ? (
        <Note>читаю бібліотеку…</Note>
      ) : !current ? (
        <Note>Наборів ще немає — заведіть перший</Note>
      ) : (
        // Ключ набором: чернетка налаштувань і пошук — свої в кожного, і вміст заїжджає заново.
        <div key={current.id} className={enter}>
          <TabPanel id={id} value={current.id}>
            <AssetSetCard set={current} />
          </TabPanel>
        </div>
      )}
    </div>
  );
}

/** Що знайшлося б у тексті — щоб перевірити назви до справжнього відео. */
export function AssetProbe() {
  const [text, setText] = useState("");
  const probe = useProbeAssets();
  const hits = probe.data;

  return (
    <div className="grid gap-2">
      <Textarea
        rows={3}
        value={text}
        placeholder="назва, опис чи шматок сценарію"
        aria-label="текст для перевірки"
        onChange={(e) => setText(e.target.value)}
      />
      <div className="flex flex-wrap items-center gap-2">
        <Button size="sm" variant="outline" disabled={!text.trim() || probe.isPending} onClick={() => probe.mutate(text)}>
          перевірити
        </Button>
        {hits && hits.length === 0 && <Note>нічого не знайшлося</Note>}
        {hits?.map((hit) => (
          <Badge key={`${hit.set}/${hit.file}`} variant="secondary" title={`${hit.set} · ${hit.file}`}>
            {hit.label} ×{hit.count}
          </Badge>
        ))}
      </div>
      <ErrorNote error={probe.error} />
    </div>
  );
}
