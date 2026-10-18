import { useState } from "react";
import { PencilIcon, TrashIcon } from "lucide-react";
import { BellToggle, Button, Checkbox, ConfirmDialog, ErrorNote, InfoTip, Input, Note } from "@/shared/ui";
import { cn, fmt } from "@/shared/lib";
import type { PeopleAccount, PeopleBoard } from "@/shared/api";
import {
  useAddPerson,
  useCopyPeople,
  useDropPerson,
  useNotifyPerson,
  useStarterPeople,
  useTogglePerson,
} from "@/entities/people";
import { useActiveChannel } from "@/entities/youtube";
import { NoteEditor, PersonInfo } from "./PersonInfo";

/**
 * Список людей каналу. Додають за @ім'ям або посиланням на профіль: профіль
 * читається одразу, тож хибне ім'я відмовляє тут, а не мовчки в обході.
 *
 * Клік по людині лишає в стрічці тільки її пости, повторний — знову всіх. Це
 * той самий відбір, що й у рядку над стрічкою й на імені в пості.
 */
export function PeopleAccounts({
  board,
  selected = null,
  onSelect,
}: {
  board: PeopleBoard;
  /** Людина, до якої звужена стрічка; `null` — усі. */
  selected?: string | null;
  onSelect?: (accountId: string | null) => void;
}) {
  const [handle, setHandle] = useState("");
  const add = useAddPerson();

  const submit = () => {
    const value = handle.trim();
    if (!value) return;
    add.mutate(value, { onSuccess: () => setHandle("") });
  };

  return (
    <div className="grid gap-3">
      <div className="flex gap-2">
        <Input
          value={handle}
          placeholder="@ім'я або посилання на X"
          onChange={(e) => setHandle(e.target.value)}
          onKeyDown={(e) => {
            if (e.key === "Enter") submit();
          }}
        />
        <Button variant="outline" disabled={add.isPending || !handle.trim()} onClick={submit}>
          {add.isPending ? "читаю…" : "Додати"}
        </Button>
      </div>

      <ErrorNote error={add.error} />

      {board.accounts.length === 0 ? (
        <EmptyAccounts />
      ) : (
        <div className="grid gap-1">
          {board.accounts.map((account) => (
            <Row
              key={account.id}
              account={account}
              selected={selected === account.id}
              onSelect={onSelect && (() => onSelect(selected === account.id ? null : account.id))}
            />
          ))}
        </div>
      )}

      <Note className="flex items-center gap-1 text-xs">
        без входу в X
        <InfoTip>
          Профіль читається звичайним запитом, як відкрила б його людина без акаунта. Нічого не лайкає й ні на
          кого не підписується.
        </InfoTip>
      </Note>
    </div>
  );
}

/** Порожній список: стартовий набір про ШІ кнопкою або список сусіда. */
function EmptyAccounts() {
  const { active, channels } = useActiveChannel();
  const starter = useStarterPeople();
  const copy = useCopyPeople();
  const others = channels.filter((c) => c.id !== active);

  return (
    <div className="grid gap-2">
      <Note className="text-sm">У цього каналу ще нікого.</Note>
      <div className="flex flex-wrap items-center gap-2">
        <Button
          size="sm"
          variant="outline"
          disabled={starter.isPending}
          title="Karpathy, Altman, Amodei, Sutskever, Hassabis, Hinton, Ng, Nadella, Pichai, Brockman, Dean, Kilpatrick, Wang"
          onClick={() => starter.mutate()}
        >
          {starter.isPending ? "читаю профілі…" : "Стартовий список про ШІ"}
        </Button>
        {others.map((c) => (
          <Button key={c.id} size="sm" variant="ghost" disabled={copy.isPending} onClick={() => copy.mutate(c.id)}>
            як у «{c.title}»
          </Button>
        ))}
      </div>
      {starter.data && starter.data.problems.length > 0 && (
        <div className="text-warning grid gap-0.5 text-xs">
          {starter.data.problems.map((p) => (
            <span key={p}>{p}</span>
          ))}
        </div>
      )}
      <ErrorNote error={starter.error ?? copy.error} />
    </div>
  );
}

function Row({
  account,
  selected,
  onSelect,
}: {
  account: PeopleAccount;
  selected: boolean;
  /** Звузити стрічку до цієї людини або, якщо вже звужена, повернути всіх. */
  onSelect?: () => void;
}) {
  const toggle = useTogglePerson();
  const notify = useNotifyPerson();
  const drop = useDropPerson();
  const [editing, setEditing] = useState(false);
  const [asking, setAsking] = useState(false);

  const stats = [
    account.followers !== null && `${fmt.whole(account.followers)} читачів`,
    account.median
      ? `типовий пост: ${fmt.count(account.median.likes ?? 0)} вподобань, ` +
        `${fmt.count(account.median.views ?? 0)} переглядів, ${fmt.count(account.median.replies ?? 0)} відповідей`
      : `бази для множника ще немає (${account.sample} з 4)`,
    account.lastPostAt !== null && `останній пост ${fmt.stamp(account.lastPostAt)}`,
    `${account.fresh} у вікні`,
    account.checkedAt && `прочитано ${fmt.hhmm(account.checkedAt)}`,
  ]
    .filter(Boolean)
    .join(" · ");

  return (
    <div
      className={cn(
        "rounded-md transition-colors",
        selected ? "bg-primary/10 ring-primary/30 ring-1" : editing ? "bg-accent/40" : "hover:bg-accent/40",
      )}
    >
      <div className={cn("flex items-center gap-2 px-2 py-1.5", !account.enabled && "opacity-50")}>
        <Checkbox
          checked={account.enabled}
          disabled={toggle.isPending}
          title={account.enabled ? "читається" : "пропускається"}
          onCheckedChange={(next) => toggle.mutate({ id: account.id, enabled: next === true })}
        />

        {/* Аватар — і є посилання на профіль: окрема іконка забирала місце в імені. */}
        <a href={account.url} target="_blank" rel="noreferrer" className="shrink-0" title={`@${account.handle} на X`}>
          {account.avatar ? (
            <img src={account.avatar} alt="" referrerPolicy="no-referrer" className="size-7 rounded-full" />
          ) : (
            <div className="bg-muted size-7 rounded-full" />
          )}
        </a>

        {/*
          * Клікабельне все ім'я з підписом, а кнопкою в кнопку ⓘ не вкласти —
          * тому кнопка лежить шаром під текстом, а ⓘ піднята над нею. Числа, що
          * жили в підказці підпису, тепер у підказці цієї кнопки.
          */}
        <div className="relative grid min-w-0 flex-1">
          {onSelect ? (
            <button
              type="button"
              className="focus-visible:ring-ring/50 absolute inset-0 cursor-pointer rounded-sm outline-none focus-visible:ring-[3px]"
              aria-pressed={selected}
              aria-label={account.name}
              title={`${selected ? "показати всіх" : "лише ця людина"}\n${stats}`}
              onClick={onSelect}
            />
          ) : null}
          <div className="flex min-w-0 items-center gap-1">
            <span className={cn("truncate text-sm", selected && "text-primary font-medium")}>{account.name}</span>
            <span className="relative z-10 flex">
              <PersonInfo account={account} />
            </span>
          </div>
          <span className="text-muted-foreground truncate text-xs" title={onSelect ? undefined : stats}>
            {[
              `@${account.handle}`,
              account.followers !== null && fmt.count(account.followers),
              account.lastPostAt !== null && fmt.day(account.lastPostAt),
            ]
              .filter(Boolean)
              .join(" · ")}
          </span>
          {account.error && <span className="text-warning truncate text-xs">{account.error}</span>}
        </div>

        <BellToggle
          on={account.notify}
          disabled={notify.isPending}
          onToggle={() => notify.mutate({ id: account.id, notify: !account.notify })}
        />

        <Button
          variant="ghost"
          size="sm"
          className="px-1.5"
          title={account.note ? "редагувати зноску" : "додати зноску"}
          aria-label={account.note ? "Редагувати зноску" : "Додати зноску"}
          aria-expanded={editing}
          onClick={() => setEditing(!editing)}
        >
          <PencilIcon />
        </Button>

        <Button
          variant="ghost"
          size="sm"
          className="px-1.5"
          disabled={drop.isPending}
          title="прибрати людину зі списку"
          onClick={() => setAsking(true)}
        >
          <TrashIcon />
        </Button>
      </div>

      <ConfirmDialog
        open={asking}
        action="Прибрати"
        busy={drop.isPending}
        error={drop.error}
        onConfirm={() => drop.mutate(account.id, { onSuccess: () => setAsking(false) })}
        onCancel={() => {
          drop.reset();
          setAsking(false);
        }}
      >
        <b className="text-foreground">{account.name}</b> зникне зі списку разом зі своїми постами.
      </ConfirmDialog>
      {editing && <NoteEditor account={account} onClose={() => setEditing(false)} />}
    </div>
  );
}
