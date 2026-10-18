import { useState } from "react";
import { Button, ErrorNote, InfoTip, Textarea } from "@/shared/ui";
import type { PeopleAccount } from "@/shared/api";
import { useSetPersonNote } from "@/entities/people";

/** Зноска — кілька речень; сервер довшу не прийме. */
export const NOTE_MAX = 600;

/**
 * Хто ця людина — за ⓘ біля імені. Своя зноска першою; опис із профілю на X
 * нижче, а без зноски — він і є відповіддю. Немає ні того, ні того — немає й ⓘ.
 */
export function PersonInfo({ account }: { account: Pick<PeopleAccount, "name" | "note" | "bio"> }) {
  if (!account.note && !account.bio) return null;
  return (
    <InfoTip label={`Хто це: ${account.name}`} align="start">
      {account.note && <p className="whitespace-pre-wrap">{account.note}</p>}
      {account.bio && (
        <p className={account.note ? "text-muted-foreground mt-2 text-xs" : undefined}>
          {account.note && <span className="font-medium">У профілі X: </span>}
          {account.bio}
        </p>
      )}
    </InfoTip>
  );
}

/**
 * Редагування зноски просто в рядку людини. Порожня й «Прибрати» — одне й те
 * саме: зноски не стане, за ⓘ лишиться опис із профілю.
 * Ctrl+Enter — зберегти, Esc — закрити без змін.
 */
export function NoteEditor({ account, onClose }: { account: PeopleAccount; onClose: () => void }) {
  const [text, setText] = useState(account.note ?? "");
  const save = useSetPersonNote();
  const length = text.trim().length;
  const changed = text.trim() !== (account.note ?? "");

  const submit = (note: string | null) => save.mutate({ id: account.id, note }, { onSuccess: onClose });

  return (
    <div className="grid gap-2 px-2 pb-2">
      <Textarea
        value={text}
        rows={3}
        autoFocus
        maxLength={NOTE_MAX}
        placeholder="хто це і чому його думка важить"
        aria-label={`Зноска про ${account.name}`}
        onChange={(e) => setText(e.target.value)}
        onKeyDown={(e) => {
          if (e.key === "Escape") onClose();
          if (e.key === "Enter" && (e.ctrlKey || e.metaKey) && changed) submit(text.trim() || null);
        }}
      />
      <div className="flex flex-wrap items-center gap-2">
        <Button size="sm" disabled={save.isPending || !changed} onClick={() => submit(text.trim() || null)}>
          Зберегти
        </Button>
        {account.note && (
          <Button size="sm" variant="ghost" disabled={save.isPending} onClick={() => submit(null)}>
            Прибрати
          </Button>
        )}
        <Button size="sm" variant="ghost" disabled={save.isPending} onClick={onClose}>
          Скасувати
        </Button>
        <span className="text-muted-foreground ml-auto text-xs tabular-nums">
          {length}/{NOTE_MAX}
        </span>
      </div>
      <ErrorNote error={save.error} />
    </div>
  );
}
