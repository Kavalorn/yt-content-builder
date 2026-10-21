import { Fragment, useState } from "react";
import {
  BookmarkIcon,
  EyeIcon,
  ExternalLinkIcon,
  HeartIcon,
  LanguagesIcon,
  Loader2Icon,
  MessageCircleIcon,
  PinIcon,
  PlayIcon,
  Repeat2Icon,
} from "lucide-react";
import { Button } from "@/shared/ui";
import { cn, fmt } from "@/shared/lib";
import type { PeopleAccount, PeoplePost, PeopleQuote } from "@/shared/api";
import { useTranslatePost } from "@/entities/people";
import { PlanButton } from "@/features/plan-video";
import { SummaryPreview, SummaryTrigger, usePostSummary } from "@/features/story-summary";
import { Multiplier } from "./Multiplier";
import { PersonInfo } from "./PersonInfo";

/**
 * Пост людини — карткою, а не рядком таблиці: тут читають текст, а не
 * порівнюють числа.
 *
 * Картка щільна: шапка — лише рядок тексту, а числа, «показати весь» і дії
 * ділять один рядок унизу. Порожній рядок між абзацами — невеликий відступ, а
 * не цілий рядок висоти: у лонгрідах Karpathy таких по десятку. Довгий пост
 * згорнутий до початку — стрічка з розгорнутими лонгрідами не гортається.
 */

/** Довше — згортаємо до початку такої довжини. */
const LONG = 280;

const URL_RE = /(https?:\/\/[^\s]+)/g;

/** Посилання в тексті — клікабельні; решта як є, з переносами. */
function Linked({ text }: { text: string }) {
  const parts = text.split(URL_RE);
  return (
    <>
      {parts.map((part, i) =>
        i % 2 === 1 ? (
          <a key={i} href={part} target="_blank" rel="noreferrer" className="text-primary break-all hover:underline">
            {part.replace(/^https?:\/\/(www\.)?/, "")}
          </a>
        ) : (
          <Fragment key={i}>{part}</Fragment>
        ),
      )}
    </>
  );
}

const paragraphs = (text: string) =>
  text
    .split(/\n\s*\n/)
    .map((p) => p.trim())
    .filter(Boolean);

/** Початок довгого поста — до межі слова. */
function excerpt(text: string): string {
  const cut = text.slice(0, LONG);
  const space = cut.lastIndexOf(" ");
  return `${(space > LONG * 0.6 ? cut.slice(0, space) : cut).trimEnd()}…`;
}

/** «3 год», «вчора» — для свіжого; дата — для давнішого за тиждень. */
export function when(publishedAt: number, now: number): string {
  const hours = (now - publishedAt) / 3_600_000;
  return hours < 24 * 7 ? fmt.age(Math.max(0, hours)) : fmt.day(publishedAt);
}

/** Знаків у пості — кодовими точками, як рахує й X: емодзі — один знак, а не два. */
export const chars = (text: string) => Array.from(text).length;

/** Перший рядок поста — назва чернетки, якщо з нього роблять відео. */
export const titleOf = (post: PeoplePost) => {
  const line = post.text.split("\n").find((l) => l.trim()) ?? post.text;
  return line.length > 100 ? `${line.slice(0, 97)}…` : line;
};

export function PostCard({
  post,
  account,
  fresh = false,
  now,
  onAccount,
}: {
  post: PeoplePost;
  /** Людина зі списку — за її зноскою ⓘ біля імені. */
  account?: PeopleAccount;
  /** З останнього обходу: смужка зліва, легке тло й «нове» в шапці. */
  fresh?: boolean;
  now: number;
  onAccount: (accountId: string) => void;
}) {
  const [open, setOpen] = useState(false);
  const translate = useTranslatePost();
  const summary = usePostSummary(post);
  // Щойно складений приходить відповіддю раніше, ніж стрічка перечитається.
  const translation = post.translation ?? translate.data ?? null;
  const [uk, setUk] = useState(false);
  const showUk = uk && translation !== null;

  const body = showUk ? translation.text : post.text;
  const long = body.length > LONG;
  const shown = long && !open ? excerpt(body) : body;

  const onTranslate = () => {
    if (translation) setUk(!uk);
    else translate.mutate({ id: post.id }, { onSuccess: () => setUk(true) });
  };

  return (
    <SummaryPreview state={summary} side="right">
      <article
        className={cn(
          "hover:bg-accent/30 flex gap-2.5 rounded-lg border px-3 py-2 transition-colors",
          fresh && "border-primary/40 bg-primary/6 shadow-[inset_3px_0_0_var(--primary)]",
          summary.open && "bg-accent/40",
        )}
      >
        {post.avatar ? (
          <img src={post.avatar} alt="" referrerPolicy="no-referrer" className="mt-0.5 size-8 shrink-0 rounded-full" />
        ) : (
          <div className="bg-muted mt-0.5 size-8 shrink-0 rounded-full" />
        )}

        <div className="grid min-w-0 flex-1 gap-1">
          <header className="flex min-w-0 items-center gap-1.5 text-sm leading-tight">
            <button
              type="button"
              className="truncate font-medium hover:underline"
              title="лише ця людина"
              onClick={() => onAccount(post.accountId)}
            >
              {post.name}
            </button>
            {account && <PersonInfo account={account} />}
            <span className="text-muted-foreground truncate">@{post.handle}</span>
            <span className="text-muted-foreground shrink-0" title={fmt.stamp(post.publishedAt)}>
              · {when(post.publishedAt, now)}
            </span>
            {fresh && (
              <span className="text-primary shrink-0 text-xs font-medium" title="з останнього обходу">
                нове
              </span>
            )}
            {post.pinned && (
              <span className="text-muted-foreground flex shrink-0 items-center gap-0.5 text-xs" title="закріплений у профілі">
                <PinIcon className="size-3" />
                закріплений
              </span>
            )}
          </header>

          <div className="grid gap-1 text-sm leading-snug wrap-break-word">
            {paragraphs(shown).map((p, i) => (
              <p key={i} className="whitespace-pre-wrap">
                <Linked text={p} />
              </p>
            ))}
          </div>

          {post.quote && <Quote quote={post.quote} text={showUk ? translation.quote : null} />}
          {post.media.length > 0 && <Media post={post} />}

          <footer className="text-muted-foreground flex min-h-6 flex-wrap items-center gap-x-3 gap-y-0.5 text-xs tabular-nums">
            <Metric
              icon={HeartIcon}
              value={post.likes}
              title="вподобання"
              times={post.outlier.likes}
              typical={account?.median?.likes ?? null}
            />
            <Metric icon={Repeat2Icon} value={post.reposts} title="репости" />
            <Metric
              icon={MessageCircleIcon}
              value={post.replies}
              title="відповіді"
              times={post.outlier.replies}
              typical={account?.median?.replies ?? null}
            />
            <Metric icon={BookmarkIcon} value={post.bookmarks} title="закладки" />
            <Metric
              icon={EyeIcon}
              value={post.views}
              title="перегляди"
              times={post.outlier.views}
              typical={account?.median?.views ?? null}
            />

            <div className="ml-auto flex items-center gap-0.5">
              <span title={showUk ? "знаків у перекладі" : "знаків у пості"}>{fmt.whole(chars(body))} зн.</span>
              <span aria-hidden>·</span>
              {long && (
                <button type="button" className="hover:text-foreground mr-1" onClick={() => setOpen(!open)}>
                  {open ? "згорнути" : "показати весь"}
                </button>
              )}
              <button
                type="button"
                className={cn("hover:text-foreground mr-1 flex items-center gap-1", showUk && "text-primary")}
                disabled={translate.isPending}
                title={translation ? `переклад: ${translation.modelTitle}` : "перекласти українською"}
                onClick={onTranslate}
              >
                {translate.isPending ? <Loader2Icon className="size-3.5 animate-spin" /> : <LanguagesIcon className="size-3.5" />}
                {translate.isPending ? "перекладаю…" : showUk ? "оригінал" : "українською"}
              </button>
              <SummaryTrigger state={summary} label={false} className="h-6 px-1.5 has-[>svg]:px-1.5" />
              <PlanButton
                title={titleOf(post)}
                source={post.url}
                variant="ghost"
                label=""
                className="h-6 px-1.5 has-[>svg]:px-1.5"
              />
              <Button variant="ghost" size="icon-sm" className="size-6" asChild>
                <a href={post.url} target="_blank" rel="noreferrer" title="відкрити на X" aria-label="відкрити на X">
                  <ExternalLinkIcon className="size-3.5" />
                </a>
              </Button>
            </div>
          </footer>
          {/* Рядком, а не плашкою: картка щільна, а відмова коротка. */}
          {translate.error && <span className="text-destructive text-xs">{translate.error.message}</span>}
        </div>
      </article>
    </SummaryPreview>
  );
}

/** Число поста й, де є з чим порівняти, множник проти типового поста цієї людини. */
function Metric({
  icon: Icon,
  value,
  title,
  times = null,
  typical = null,
}: {
  icon: typeof HeartIcon;
  value: number | null;
  title: string;
  times?: number | null;
  typical?: number | null;
}) {
  if (value === null) return null;
  const hint = [
    `${title}: ${fmt.whole(value)}`,
    typical !== null && `типово для людини ${fmt.whole(typical)}`,
    times !== null && `${fmt.times(times)} від типового`,
  ]
    .filter(Boolean)
    .join(" · ");

  return (
    <span className="flex items-center gap-1" title={hint}>
      <Icon className="size-3.5" />
      {fmt.count(value)}
      {times !== null && <Multiplier times={times} className="ml-0.5" />}
    </span>
  );
}

/**
 * Процитований пост — двома рядками, абзаци злиті: це довідка, а не друге
 * читання. `text` — переклад, коли картка показує українською.
 */
function Quote({ quote, text }: { quote: PeopleQuote; text: string | null }) {
  return (
    <a
      href={quote.url}
      target="_blank"
      rel="noreferrer"
      className="hover:bg-accent/40 grid rounded-md border px-2 py-1 text-xs leading-snug transition-colors"
    >
      <span className="truncate">
        <span className="font-medium">{quote.name}</span> <span className="text-muted-foreground">@{quote.handle}</span>
      </span>
      <span className="text-muted-foreground line-clamp-2 wrap-break-word">{(text ?? quote.text).replace(/\s+/g, " ")}</span>
    </a>
  );
}

/** Мініатюри — до чотирьох, як на самому X. Відео — кадром із позначкою. */
function Media({ post }: { post: PeoplePost }) {
  return (
    <a href={post.url} target="_blank" rel="noreferrer" className="flex gap-1 overflow-hidden">
      {post.media.slice(0, 4).map((m, i) => (
        <span key={i} className="relative shrink-0">
          <img
            src={m.thumb}
            alt=""
            loading="lazy"
            referrerPolicy="no-referrer"
            className="bg-muted h-16 max-w-32 rounded border object-cover"
          />
          {m.kind !== "photo" && (
            <span className="absolute inset-0 grid place-items-center">
              <span className="rounded-full bg-black/60 p-1 text-white">
                <PlayIcon className="size-3" />
              </span>
            </span>
          )}
        </span>
      ))}
    </a>
  );
}
