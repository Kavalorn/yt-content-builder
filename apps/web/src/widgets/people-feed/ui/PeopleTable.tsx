import type { ReactNode } from "react";
import { ArrowDownIcon, ArrowUpDownIcon, ArrowUpIcon, ExternalLinkIcon, PinIcon } from "lucide-react";
import { Button, Skeleton, Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/shared/ui";
import { cn, fmt } from "@/shared/lib";
import type { PeopleAccount, PeopleBoard, PeoplePost, PeopleSort, SortDir } from "@/shared/api";
import { PEOPLE_SORT_WAYS, PEOPLE_SORTS, peopleSortDir, type PeopleOrder } from "@/entities/people";
import { PlanButton } from "@/features/plan-video";
import { SummaryPreview, SummaryTrigger, usePostSummary } from "@/features/story-summary";
import { Multiplier } from "./Multiplier";
import { PersonInfo } from "./PersonInfo";
import { chars, titleOf, when } from "./PostCard";

/**
 * Пости людей щільним списком — як стрічка «Статей»: рядок на пост, числа
 * стовпцями. Заголовок стовпця шикує: клік — порядок за ним із природного
 * напряму, ще клік — навпаки. Стовпці, що не влізли, ховаються, а людина й вік
 * переїжджають другим рядком під пост. Читати повністю й перекладати — у
 * картках; тут повний текст у підказці рядка.
 */

const COLUMNS = 10;

function SortHead({
  sortKey,
  shown,
  onSort,
  label,
  className,
}: {
  sortKey: PeopleSort;
  shown: PeopleOrder;
  onSort: (sort: PeopleSort, dir: SortDir) => void;
  label?: ReactNode;
  className?: string;
}) {
  const active = shown.sort === sortKey;
  const next: SortDir = active ? (shown.dir === "asc" ? "desc" : "asc") : peopleSortDir(sortKey);
  const known = PEOPLE_SORTS.find((s) => s.value === sortKey);
  return (
    <TableHead
      className={cn("text-right", className)}
      aria-sort={active ? (shown.dir === "asc" ? "ascending" : "descending") : undefined}
    >
      <button
        type="button"
        title={`${known?.label ?? sortKey}: ${known?.hint ?? ""} — ${PEOPLE_SORT_WAYS[sortKey][next]}`}
        className={cn(
          "group/head -mx-1.5 inline-flex h-7 items-center gap-1 rounded-md px-1.5 whitespace-nowrap transition-colors",
          "hover:bg-accent hover:text-foreground focus-visible:ring-ring/50 outline-none focus-visible:ring-[3px]",
          active && "text-foreground",
        )}
        onClick={() => onSort(sortKey, next)}
      >
        {label ?? known?.label ?? sortKey}
        {active ? (
          shown.dir === "asc" ? (
            <ArrowUpIcon className="text-primary size-3 shrink-0" />
          ) : (
            <ArrowDownIcon className="text-primary size-3 shrink-0" />
          )
        ) : (
          <ArrowUpDownIcon className="size-3 shrink-0 opacity-0 transition-opacity group-hover/head:opacity-60 group-focus-visible/head:opacity-60" />
        )}
      </button>
    </TableHead>
  );
}

export function PeopleTable({
  board,
  shown,
  onSort,
  loading,
  now,
  empty,
  onAccount,
}: {
  board: PeopleBoard | undefined;
  shown: PeopleOrder;
  onSort: (sort: PeopleSort, dir: SortDir) => void;
  loading: boolean;
  now: number;
  /** Що показати замість рядків, коли постів немає. */
  empty: ReactNode;
  onAccount: (accountId: string) => void;
}) {
  const posts = board?.posts ?? [];
  const accounts = new Map((board?.accounts ?? []).map((a) => [a.id, a]));
  // Принесене останнім обходом — підсвічене. Межі немає (обходів менше двох) — нічого.
  const newSince = board?.sweep.newSince ?? null;
  const sorting = { shown, onSort };

  return (
    <div className="@container">
      <Table scroll={false}>
        <TableHeader className="[&_th]:bg-background [&_th]:sticky [&_th]:top-(--shell-top,0px) [&_th]:z-20 [&_th]:h-10 [&_th]:shadow-[inset_0_-1px_0_var(--border)] [&_tr]:border-b-0">
          <TableRow className="hover:bg-transparent">
            <TableHead className="w-full">Пост</TableHead>
            <SortHead {...sorting} sortKey="person" className="hidden text-left @4xl:table-cell" />
            <SortHead {...sorting} sortKey="outlier" label="×" />
            <SortHead {...sorting} sortKey="likes" label="♥" />
            <SortHead {...sorting} sortKey="views" label="Перегл." className="hidden @2xl:table-cell" />
            <SortHead {...sorting} sortKey="replies" label="Відп." className="hidden @5xl:table-cell" />
            <SortHead {...sorting} sortKey="length" label="Зн." className="hidden @3xl:table-cell" />
            <SortHead {...sorting} sortKey="fresh" className="hidden @2xl:table-cell" />
            <TableHead className="text-right">{board?.rateable ? "Оцінка" : "Зміст"}</TableHead>
            <TableHead className="w-0 pr-0">
              <span className="sr-only">Дії</span>
            </TableHead>
          </TableRow>
        </TableHeader>

        <TableBody>
          {loading && !board ? (
            Array.from({ length: 8 }, (_, i) => (
              <TableRow key={i} className="hover:bg-transparent">
                <TableCell colSpan={COLUMNS} className="py-2">
                  <Skeleton className="h-6" />
                </TableCell>
              </TableRow>
            ))
          ) : posts.length === 0 ? (
            <TableRow className="hover:bg-transparent">
              <TableCell colSpan={COLUMNS} className="py-8 text-center">
                <div className="inline-block text-left">{empty}</div>
              </TableCell>
            </TableRow>
          ) : (
            posts.map((post) => (
              <Row
                key={post.id}
                post={post}
                account={accounts.get(post.accountId)}
                fresh={newSince !== null && post.firstSeen > newSince}
                now={now}
                onAccount={onAccount}
              />
            ))
          )}
        </TableBody>
      </Table>
    </div>
  );
}

/**
 * Рядок поста. `fresh` — з останнього обходу: смужка зліва, легке тло й
 * крапка, як у «Статтях». Як і там, стовпець «Оцінка» — кнопка «коротко»: на
 * ній оцінка під канал, а картка змісту виїжджає вбік від рядка.
 */
function Row({
  post,
  account,
  fresh,
  now,
  onAccount,
}: {
  post: PeoplePost;
  account: PeopleAccount | undefined;
  fresh: boolean;
  now: number;
  onAccount: (accountId: string) => void;
}) {
  const text = post.text;
  const summary = usePostSummary(post);
  const person = (
    <button type="button" className="hover:text-foreground truncate hover:underline" title="лише ця людина" onClick={() => onAccount(post.accountId)}>
      {post.name}
    </button>
  );

  return (
    <SummaryPreview state={summary} side="right">
      <TableRow className={cn(summary.open ? "bg-accent/40" : fresh && "bg-primary/6")}>
        {/* `max-w-0` при `w-full` — щоб клітинка обрізала текст, а не розпирала таблицю. */}
        <TableCell className={cn("w-full max-w-0 py-1.5", fresh && "shadow-[inset_3px_0_0_var(--primary)]")}>
          <a
            href={post.url}
            target="_blank"
            rel="noreferrer"
            className="flex items-center gap-1 text-sm hover:underline"
            title={`${fresh ? "нове з останнього обходу · " : ""}${text.length > 600 ? `${text.slice(0, 600)}…` : text}`}
          >
            {fresh && <span className="bg-primary mr-0.5 size-1.5 shrink-0 rounded-full" aria-label="нове" />}
            {post.pinned && <PinIcon className="text-muted-foreground size-3 shrink-0" aria-label="закріплений" />}
            <span className="truncate @max-xl:line-clamp-2 @max-xl:whitespace-normal">{text.replace(/\s+/g, " ")}</span>
          </a>
          {/* Те, чиї стовпці не влізли, — другим рядком. */}
          <div className="text-muted-foreground flex min-w-0 items-center gap-x-2 text-xs @4xl:hidden">
            <span className="flex min-w-0 items-center gap-1">
              {person}
              {account && <PersonInfo account={account} />}
            </span>
            <span className="shrink-0 @2xl:hidden">{when(post.publishedAt, now)}</span>
          </div>
        </TableCell>
  
        <TableCell className="text-muted-foreground hidden text-xs @4xl:table-cell">
          <div className="flex max-w-40 items-center gap-1.5">
            {post.avatar && <img src={post.avatar} alt="" referrerPolicy="no-referrer" className="size-5 shrink-0 rounded-full" />}
            {person}
            {account && <PersonInfo account={account} />}
          </div>
        </TableCell>
  
        <TableCell className="text-right">
          {post.outlier.likes === null ? (
            <span className="text-muted-foreground text-xs">—</span>
          ) : (
            <Multiplier
              times={post.outlier.likes}
              title={[
                `вподобання ${fmt.times(post.outlier.likes)}`,
                post.outlier.views !== null && `перегляди ${fmt.times(post.outlier.views)}`,
                post.outlier.replies !== null && `відповіді ${fmt.times(post.outlier.replies)}`,
              ]
                .filter(Boolean)
                .join(" · ") + " від типового для людини"}
            />
          )}
        </TableCell>
  
        <TableCell className="text-right text-xs tabular-nums" title={post.likes === null ? undefined : fmt.whole(post.likes)}>
          {post.likes === null ? <span className="text-muted-foreground">—</span> : fmt.count(post.likes)}
        </TableCell>
        <TableCell
          className="hidden text-right text-xs tabular-nums @2xl:table-cell"
          title={post.views === null ? undefined : fmt.whole(post.views)}
        >
          {post.views === null ? <span className="text-muted-foreground">—</span> : fmt.count(post.views)}
        </TableCell>
        <TableCell className="hidden text-right text-xs tabular-nums @5xl:table-cell">
          {post.replies === null ? <span className="text-muted-foreground">—</span> : fmt.count(post.replies)}
        </TableCell>
        <TableCell className="hidden text-right text-xs tabular-nums @3xl:table-cell">{fmt.whole(chars(text))}</TableCell>
        <TableCell
          className="text-muted-foreground hidden text-right text-xs whitespace-nowrap @2xl:table-cell"
          title={fmt.stamp(post.publishedAt)}
        >
          {when(post.publishedAt, now)}
        </TableCell>
  
        <TableCell className="py-1 text-right">
          <SummaryTrigger state={summary} label={false} className="px-1.5" />
        </TableCell>
  
        <TableCell className="py-1 pr-0">
          <div className="flex shrink-0 items-center justify-end gap-0.5">
            <PlanButton title={titleOf(post)} source={post.url} variant="ghost" label="" className="px-1.5" />
            <Button variant="ghost" size="sm" className="px-1.5" asChild>
              <a href={post.url} target="_blank" rel="noreferrer" title="відкрити на X" aria-label="відкрити на X">
                <ExternalLinkIcon />
              </a>
            </Button>
          </div>
        </TableCell>
      </TableRow>
    </SummaryPreview>
  );
}
