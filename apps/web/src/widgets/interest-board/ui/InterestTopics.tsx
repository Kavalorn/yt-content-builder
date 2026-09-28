import { useId, useState } from "react";
import { SearchIcon, TrashIcon } from "lucide-react";
import {
  Button,
  Checkbox,
  ErrorNote,
  InfoTip,
  Input,
  Label,
  Note,
  RadioGroup,
  RadioGroupItem,
  Sparkline,
} from "@/shared/ui";
import { cn, fmt } from "@/shared/lib";
import type { InterestBoard, InterestLookup, InterestSource, InterestTopic } from "@/shared/api";
import {
  MAX_PICKED,
  momentumLabel,
  pickedOf,
  SERIES_COLORS,
  SOURCE_LABEL,
  SOURCE_SHORT,
  TopicChip,
  useAddTopic,
  useInterestLookup,
  useInterestPrefs,
  useRemoveTopic,
} from "@/entities/interest";

/**
 * Теми каналу: що на графіку, як іде кожна і як заходить у ніші.
 *
 * Список стоїть праворуч від графіка, як канали біля дошки відео: з ним
 * звіряються, дивлячись на лінії, — «чия це», «чи додалась учорашня».
 *
 * Нова тема заводиться у два кроки навмисно. Назва статті Вікіпедії рідко
 * збігається з темою («React» — це сторінка неоднозначності), і вгадана
 * навмання стаття мовчки дала б чужі числа. Тож спершу пошук, потім людина
 * обирає, що саме рахувати.
 */
export function InterestTopics({ board }: { board: InterestBoard }) {
  const picked = useInterestPrefs((s) => s.picked);
  const slots = useInterestPrefs((s) => s.slots);
  const source = useInterestPrefs((s) => s.source);
  const toggle = useInterestPrefs((s) => s.toggle);
  const chosen = pickedOf({ picked, slots }, board.topics.map((t) => t.id));

  return (
    <div className="grid gap-3">
      <AddTopic board={board} />

      {board.topics.length === 0 ? (
        <Note className="text-sm">Тем ще немає.</Note>
      ) : (
        <div className="grid gap-1">
          {board.topics.map((topic) => (
            <Row
              key={topic.id}
              topic={topic}
              source={source}
              slot={chosen.find((p) => p.id === topic.id)?.slot ?? null}
              full={chosen.length >= MAX_PICKED}
              onToggle={() => toggle(topic.id, chosen)}
            />
          ))}
        </div>
      )}

      <Note className="flex items-center gap-1 text-xs">
        {board.topics.length} з {board.limit} · квоти не витрачають
        <InfoTip>
          <p>Два відкриті джерела без ключів:</p>
          <ul>
            <li>
              <b className="font-medium">Вікіпедія</b> — перегляди англійської статті людьми: найближче до
              «скільки шукали».
            </li>
            <li>
              <b className="font-medium">Hacker News</b> — бали дописів, у назві яких є тема: скільки
              говорили розробники.
            </li>
          </ul>
          <p>
            Зміна — останній тиждень проти середнього за чотири попередні. Росте — від +50 % і лише коли
            тиждень помітний (від 300 переглядів чи 30 балів).
          </p>
          <p>«У ніші» — відео конкурентів із темою в назві за {board.topics[0]?.niche.days ?? 60} днів і їхній типовий множник.</p>
          <p>Ряди дочитуються раз на пів доби; історія — два роки.</p>
        </InfoTip>
      </Note>
    </div>
  );
}

function Row({
  topic,
  source,
  slot,
  full,
  onToggle,
}: {
  topic: InterestTopic;
  source: InterestSource;
  slot: number | null;
  full: boolean;
  onToggle: () => void;
}) {
  const remove = useRemoveTopic();
  const on = slot !== null;
  // Крива — того джерела, що на графіку; немає його в темі — того, яким тема росте.
  const shown = topic.series.find((s) => s.source === source) ?? topic.series.find((s) => s.source === topic.lead?.source);
  const errors = topic.series.filter((s) => s.error);

  return (
    <div className="hover:bg-accent/40 grid gap-1 rounded-md px-2 py-1.5 transition-colors">
      <div className="flex items-center gap-2">
        <Checkbox
          checked={on}
          disabled={!on && full}
          aria-label={on ? `зняти «${topic.title}» з графіка` : `показати «${topic.title}» на графіку`}
          title={!on && full ? `на графіку вже ${MAX_PICKED} теми` : undefined}
          onCheckedChange={onToggle}
        />
        <span
          aria-hidden
          className={cn("size-2.5 shrink-0 rounded-full", !on && "border-border border")}
          style={on ? { backgroundColor: SERIES_COLORS[slot] } : undefined}
        />
        <span className="min-w-0 flex-1 truncate text-sm font-medium">{topic.title}</span>
        <TopicChip momentum={topic.lead} source={topic.lead?.source ?? null} className="shrink-0" />
        <Button
          variant="ghost"
          size="sm"
          className="px-1.5"
          disabled={remove.isPending}
          title="прибрати тему"
          aria-label={`прибрати «${topic.title}»`}
          onClick={() => remove.mutate(topic.id)}
        >
          <TrashIcon />
        </Button>
      </div>

      <div className="grid grid-cols-[minmax(0,1fr)_5rem] items-center gap-2 pl-6">
        <div className="text-muted-foreground grid min-w-0 gap-0.5 text-xs">
          <span className="truncate">
            {topic.series.map((s, i) => (
              <span key={s.source}>
                {i > 0 && " · "}
                <a
                  href={s.url}
                  target="_blank"
                  rel="noreferrer"
                  className={cn("hover:text-foreground hover:underline", s.rising && "text-primary")}
                  title={`${SOURCE_LABEL[s.source]}: ${s.key}`}
                >
                  {SOURCE_SHORT[s.source]} {momentumLabel(s)}
                </a>
              </span>
            ))}
          </span>
          <span className="truncate">
            {topic.niche.videos > 0 ? (
              <a
                href={topic.niche.top?.url}
                target="_blank"
                rel="noreferrer"
                className="hover:text-foreground hover:underline"
                title={topic.niche.top ? `найкраще: ${topic.niche.top.title}` : undefined}
              >
                у ніші {topic.niche.videos} відео
                {topic.niche.median !== null && ` · типово ${fmt.times(topic.niche.median)}`}
              </a>
            ) : (
              "у ніші відео ще немає"
            )}
          </span>
        </div>
        {shown && <Sparkline values={shown.weekly.slice(-26)} className="h-6" />}
      </div>

      {errors.map((s) => (
        <span key={s.source} className="text-warning truncate pl-6 text-xs" title={s.error ?? undefined}>
          {SOURCE_SHORT[s.source]}: {s.error}
        </span>
      ))}
    </div>
  );
}

/** Без статті — окремим значенням: Radix не приймає порожнього. */
const NONE = "—";

function AddTopic({ board }: { board: InterestBoard }) {
  const [title, setTitle] = useState("");
  const lookup = useInterestLookup();
  const add = useAddTopic();
  const found = lookup.data && lookup.data.query === title.trim() ? lookup.data : null;
  const full = board.topics.length >= board.limit;

  const search = () => {
    const q = title.trim();
    if (q) lookup.mutate(q);
  };

  return (
    <div className="grid gap-2">
      <div className="flex gap-2">
        <Input
          value={title}
          placeholder="тема: Bun, Claude Code, WebGPU"
          maxLength={60}
          disabled={full}
          onChange={(e) => setTitle(e.target.value)}
          onKeyDown={(e) => {
            if (e.key === "Enter") search();
          }}
        />
        <Button variant="outline" disabled={full || lookup.isPending || !title.trim()} onClick={search}>
          <SearchIcon />
          {lookup.isPending ? "шукаю…" : "Знайти"}
        </Button>
      </div>

      <ErrorNote error={lookup.error} />

      {found && (
        <Candidates
          key={found.query}
          found={found}
          pending={add.isPending}
          onAdd={(wiki) =>
            add.mutate(
              { title: found.query, wiki },
              {
                onSuccess: () => {
                  setTitle("");
                  lookup.reset();
                },
              },
            )
          }
          onCancel={() => lookup.reset()}
        />
      )}

      <ErrorNote error={add.error} />
    </div>
  );
}

/**
 * Що рахувати для нової теми: стаття Вікіпедії. Типово — перша (сторінки
 * неоднозначності сервер уже відсіяв); Hacker News шукається самою назвою.
 */
function Candidates({
  found,
  pending,
  onAdd,
  onCancel,
}: {
  found: InterestLookup;
  pending: boolean;
  onAdd: (wiki: string | null) => void;
  onCancel: () => void;
}) {
  const [wiki, setWiki] = useState(found.wiki[0]?.title ?? NONE);

  return (
    <div className="bg-sunken grid gap-3 rounded-md border p-2.5">
      <fieldset className="grid gap-1.5">
        <legend className="mb-1 text-xs font-medium">Стаття Вікіпедії</legend>
        <RadioGroup value={wiki} onValueChange={setWiki} className="gap-1.5">
          {found.wiki.map((a) => (
            <Choice key={a.title} value={a.title} label={a.title} meta={a.description} href={a.url} />
          ))}
          <Choice value={NONE} label="без статті" />
        </RadioGroup>
      </fieldset>

      {found.problems.map((problem) => (
        <span key={problem} className="text-warning text-xs">
          {problem}
        </span>
      ))}

      <div className="flex items-center gap-2">
        <Button
          size="sm"
          disabled={pending}
          onClick={() => onAdd(wiki === NONE ? null : wiki)}
        >
          {pending ? "читаю історію…" : `Додати «${found.query}»`}
        </Button>
        <Button size="sm" variant="ghost" disabled={pending} onClick={onCancel}>
          скасувати
        </Button>
      </div>
    </div>
  );
}

function Choice({ value, label, meta, href }: { value: string; label: string; meta?: string | null; href?: string }) {
  const id = useId();
  return (
    <div className="flex items-start gap-2">
      <RadioGroupItem id={id} value={value} className="mt-0.5" />
      <div className="grid min-w-0 flex-1">
        <Label htmlFor={id} className="truncate text-sm font-normal">
          {label}
        </Label>
        {meta && <span className="text-muted-foreground truncate text-xs">{meta}</span>}
      </div>
      {href && (
        <a
          href={href}
          target="_blank"
          rel="noreferrer"
          className="text-muted-foreground hover:text-foreground shrink-0 text-xs"
          title="відкрити"
        >
          ↗
        </a>
      )}
    </div>
  );
}
