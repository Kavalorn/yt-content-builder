import { useState } from "react";
import { PlusIcon } from "lucide-react";
import { Badge, Button, ErrorNote, Input, Note, Textarea } from "@/shared/ui";
import { useAssetSets, useCreateAssetSet, useProbeAssets } from "@/entities/asset-set";
import { AssetSetCard } from "./AssetSetCard";

/**
 * Усі набори бібліотеки й новий. Набір із форми одразу підкладається обом
 * крокам: його заводять, щоб ним користуватись. Тека, яку поклали в бібліотеку
 * руками, — навпаки, вимкнена, поки її не ввімкнуть тут.
 */
export function AssetSets() {
  const { data: sets = [], isPending } = useAssetSets();
  const create = useCreateAssetSet();
  const [name, setName] = useState("");

  const add = () => {
    const clean = name.trim();
    if (!clean) return;
    create.mutate(
      { name: clean, trigger: "mention", scenes: { on: true, prompt: "" }, thumb: { on: true, prompt: "" } },
      { onSuccess: () => setName("") },
    );
  };

  return (
    <div className="grid gap-4">
      <form
        className="flex flex-wrap items-center gap-2"
        onSubmit={(e) => {
          e.preventDefault();
          add();
        }}
      >
        <Input
          className="max-w-xs"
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
      <ErrorNote error={create.error} />

      {isPending ? (
        <Note>читаю бібліотеку…</Note>
      ) : sets.length === 0 ? (
        <Note>Наборів ще немає — заведіть перший</Note>
      ) : (
        sets.map((set) => <AssetSetCard key={set.id} set={set} />)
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
