import { SearchIcon } from "lucide-react";
import { Badge, Note } from "@/shared/ui";
import { fmt } from "@/shared/lib";
import type { TrendBoard } from "@/shared/api";
import { searchUrl } from "@/entities/trend";
import { PlanButton } from "@/features/plan-video";

/**
 * Про що зараз говорять — словосполученнями, які повторюються в різних авторів.
 *
 * Список окремих відео каже, ЩО вистрілило; цей — ПРО ЩО. Різниця важлива:
 * одне гучне відео може бути везінням автора, а та сама фраза в трьох різних
 * каналів — це вже попит, і саме його варто зайняти своїм відео.
 *
 * Тому число каналів тут стоїть поруч із числом відео. Три ролики одного
 * автора про одне — це його серія, а не тема ніші, і плутати їх не можна.
 */
export function TrendPhrases({ board }: { board: TrendBoard }) {
  if (board.phrases.length === 0) {
    return (
      <Note className="text-sm">
        Повторюваних фраз поки не набралось. Вони з'являються, коли кілька каналів говорять про
        одне — тобто після кількох обходів або з ширшим списком каналів.
      </Note>
    );
  }

  return (
    <div className="grid gap-1.5">
      {board.phrases.map((phrase) => (
        <div
          key={phrase.text}
          className="hover:bg-accent/40 flex flex-wrap items-center gap-2 rounded-md px-2 py-1.5 transition-colors"
        >
          <span className="text-sm font-medium">{phrase.text}</span>

          <Badge
            variant="outline"
            title="у скількох відео зустрічається і скільки різних каналів про це говорять"
          >
            {phrase.videos} відео · {phrase.channels}{" "}
            {phrase.channels === 1 ? "канал" : "канали"}
          </Badge>

          {phrase.channels === 1 && (
            <span className="text-muted-foreground text-xs">серія одного автора</span>
          )}

          <div className="ml-auto flex items-center gap-1">
            <a
              href={searchUrl(phrase.text)}
              target="_blank"
              rel="noreferrer"
              className="text-muted-foreground hover:text-foreground p-1"
              title="подивитись цю фразу в пошуку YouTube"
            >
              <SearchIcon className="size-4" />
            </a>
            <PlanButton title={phrase.text} source={searchUrl(phrase.text)} variant="ghost" label="взяти" />
          </div>
        </div>
      ))}

      <Note className="mt-1 text-xs">
        Фрази рахуються підрахунком слів у назвах — без жодної моделі. Вага враховує, наскільки
        добре зайшли відео з цією фразою, а не просто скільки разів її написали.{" "}
        {fmt.count(board.counts.shown)} відео у вибірці.
      </Note>
    </div>
  );
}
