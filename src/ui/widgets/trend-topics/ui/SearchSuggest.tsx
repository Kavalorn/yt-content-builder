import { useState } from "react";
import { Input, Note } from "@/shared/ui";
import { searchUrl, useSearchSuggest } from "@/entities/trend";
import { PlanButton } from "@/features/plan-video";

/**
 * Якими словами це шукають.
 *
 * Це друге джерело на сторінці, і воно відповідає на питання, якого числа не
 * дають. Дошка каже, що зайшло; підказки кажуть, як люди це називають, коли
 * шукають самі. Різниця між «claude code hooks» і «як налаштувати хуки в
 * claude code» — це різниця між назвою, яку знайдуть, і назвою, яку ні.
 *
 * Квоти не коштує НІЧОГО: це не Data API, а той самий ендпоінт, з якого падає
 * список під полем пошуку YouTube. Тому тут можна набирати скільки завгодно й
 * не рахувати одиниці — єдине місце на цій сторінці, де це так.
 */
export function SearchSuggest() {
  const [query, setQuery] = useState("");
  const { data: items, isFetching } = useSearchSuggest(query);

  return (
    <div className="grid gap-2">
      <Input
        value={query}
        placeholder="почніть набирати тему…"
        onChange={(e) => setQuery(e.target.value)}
      />

      {query.trim().length > 1 && (
        <>
          {isFetching && !items && <Note className="text-xs">питаю YouTube…</Note>}

          {items?.length === 0 && <Note className="text-xs">підказок немає</Note>}

          <div className="grid gap-0.5">
            {items?.map((item) => (
              <div
                key={item}
                className="hover:bg-accent/40 flex items-center gap-2 rounded-md px-2 py-1 transition-colors"
              >
                <a
                  href={searchUrl(item)}
                  target="_blank"
                  rel="noreferrer"
                  className="min-w-0 flex-1 truncate text-sm hover:underline"
                  title={item}
                >
                  {item}
                </a>
                <PlanButton title={item} source={searchUrl(item)} variant="ghost" label="взяти" />
              </div>
            ))}
          </div>
        </>
      )}

      <Note className="text-xs">
        Підказки з рядка пошуку YouTube. Квоти не витрачають — можна набирати скільки завгодно.
      </Note>
    </div>
  );
}
