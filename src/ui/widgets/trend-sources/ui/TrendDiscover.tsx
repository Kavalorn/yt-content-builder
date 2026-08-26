import { useState } from "react";
import { CheckIcon, PlusIcon, SearchIcon } from "lucide-react";
import { Badge, Button, ErrorNote, Input, Note } from "@/shared/ui";
import { fmt } from "@/shared/lib";
import type { TrendBoard, TrendCandidate } from "@/shared/api";
import { useDiscoverChannels, useFollowChannel } from "@/entities/trend";

/**
 * Знайти канали ніші словами — щоб список не складати вручну.
 *
 * Ціна тут вирішує все. У Data API для цього є `search.list`, і коштує він сто
 * одиниць за запит: шістнадцята частина доби за одне питання. Три спроби
 * підібрати формулювання — і публікувати сьогодні вже нічим. Тому основний
 * шлях читає ту саму сторінку видачі, яку відкрила б людина: вона не коштує
 * нічого, а картки знайдених каналів добираються одним запитом на всю
 * сторінку — п'ятдесят за одиницю.
 *
 * Через це ж «Додати» тут не коштує НІЧОГО: картка вже в руках, питати за неї
 * вдруге нема за що. Двадцять каналів із пошуку — це одна одиниця разом, а не
 * двадцять.
 *
 * Ціна кожної дії написана поруч із кнопкою, і платний шлях сам не вмикається:
 * сто одиниць мають витрачатись зі згоди, а не як наслідок того, що чужа
 * розмітка змінилась.
 */
export function TrendDiscover({ board }: { board: TrendBoard }) {
  const [query, setQuery] = useState("");
  const discover = useDiscoverChannels();

  const search = (text: string, paid = false) => {
    const value = text.trim();
    if (!value) return;
    setQuery(value);
    discover.mutate({ query: value, paid });
  };

  // Підказки беремо з того, що вже знайдено на дошці: фрази ніші — найкращий
  // опис ніші, який у нас є, і набирати його вдруге руками немає сенсу.
  const hints = board.phrases.slice(0, 5).map((p) => p.text);

  return (
    <div className="grid gap-3">
      <div className="flex gap-2">
        <Input
          value={query}
          placeholder="про що канали: «ai coding», «історія техніки»…"
          onChange={(e) => setQuery(e.target.value)}
          onKeyDown={(e) => {
            if (e.key === "Enter") search(query);
          }}
        />
        <Button
          variant="outline"
          disabled={discover.isPending || !query.trim()}
          onClick={() => search(query)}
        >
          <SearchIcon />
          {discover.isPending ? "шукаю…" : "Знайти"}
        </Button>
      </div>

      {hints.length > 0 && !discover.data && (
        <div className="flex flex-wrap items-center gap-1.5">
          <span className="text-muted-foreground text-xs">з дошки:</span>
          {hints.map((hint) => (
            <button
              key={hint}
              type="button"
              className="hover:bg-accent text-muted-foreground hover:text-foreground rounded-md border px-2 py-0.5 text-xs transition-colors"
              onClick={() => search(hint)}
            >
              {hint}
            </button>
          ))}
        </div>
      )}

      <ErrorNote error={discover.error} />

      {discover.data?.needsApi && (
        <div className="border-warning/40 grid gap-2 rounded-lg border p-2.5">
          <Note className="text-xs">
            Сторінку видачі прочитати не вдалося — схоже, YouTube змінив розмітку. Лишився
            шлях через API, і він коштує <b>100 одиниць</b> квоти за один запит.
          </Note>
          <Button
            size="sm"
            variant="outline"
            className="justify-self-start"
            disabled={discover.isPending}
            onClick={() => search(query, true)}
          >
            Шукати через API — 100 одиниць
          </Button>
        </div>
      )}

      {discover.data && !discover.data.needsApi && (
        <>
          <Note className="text-xs">
            Знайдено {discover.data.candidates.length} за запитом «{discover.data.query}» ·{" "}
            {discover.data.source === "page"
              ? `зі сторінки видачі, ${discover.data.units} одиниця на картки`
              : `через API, ${discover.data.units} одиниць`}
            . Додавання вже нічого не коштує.
          </Note>

          {discover.data.candidates.length === 0 ? (
            <Note className="text-sm">Нічого не знайшлось — спробуйте інакше сформулювати.</Note>
          ) : (
            <div className="grid gap-1">
              {discover.data.candidates.map((candidate) => (
                <CandidateRow key={candidate.id} candidate={candidate} />
              ))}
            </div>
          )}
        </>
      )}
    </div>
  );
}

/**
 * Кандидат у список.
 *
 * Підписники й кількість відео стоять поруч не для повноти: канал на п'ятдесят
 * підписників і канал на мільйон — різні ніші, хоч і знайшлись за одним словом,
 * а канал із трьома відео не дасть медіани взагалі й у дошку нічого не
 * принесе.
 */
function CandidateRow({ candidate }: { candidate: TrendCandidate }) {
  const follow = useFollowChannel();
  const added = follow.isSuccess || candidate.known;

  return (
    <div className="hover:bg-accent/40 flex items-start gap-2 rounded-md px-2 py-1.5 transition-colors">
      {candidate.thumb && (
        <img src={candidate.thumb} alt="" loading="lazy" className="size-8 shrink-0 rounded-full" />
      )}

      <div className="grid min-w-0 flex-1 gap-0.5">
        <div className="flex flex-wrap items-baseline gap-x-2">
          <a
            href={`https://www.youtube.com/channel/${candidate.id}`}
            target="_blank"
            rel="noreferrer"
            className="truncate text-sm font-medium hover:underline"
          >
            {candidate.title}
          </a>
          {candidate.handle && (
            <span className="text-muted-foreground text-xs">{candidate.handle}</span>
          )}
        </div>

        <span className="text-muted-foreground text-xs">
          {candidate.subs === null ? "підписників не показує" : `${fmt.count(candidate.subs)} підписників`}
          {candidate.videoCount !== null && ` · ${candidate.videoCount} відео`}
        </span>

        {candidate.description && (
          <span className="text-muted-foreground line-clamp-2 text-xs">
            {candidate.description}
          </span>
        )}
      </div>

      {added ? (
        <Badge variant="outline" className="mt-0.5 shrink-0">
          <CheckIcon />у списку
        </Badge>
      ) : (
        <Button
          size="sm"
          variant="ghost"
          className="mt-0.5 shrink-0"
          disabled={follow.isPending}
          title="додати до спостереження — квоти не коштує"
          onClick={() => follow.mutate(candidate.id)}
        >
          <PlusIcon />
          додати
        </Button>
      )}
    </div>
  );
}
