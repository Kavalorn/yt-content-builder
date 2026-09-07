import { useState } from "react";
import { TrashIcon } from "lucide-react";
import type { DraftRow } from "@/shared/api";
import { fmt } from "@/shared/lib";
import { Button, ErrorNote } from "@/shared/ui";
import { useDeleteDraft, useDrafts, useReadDraft } from "../api/drafts";
import { draftFilled, useDraft } from "../model/draft-store";

/**
 * Збережені чернетки — вхід у роботу, яку колись покинули.
 *
 * Стоїть НАД формою, і це не питання смаку. Людина приходить сюди з одним із
 * двох намірів: почати нове відео або дописати те, що вже почала. Другий намір
 * можна задовольнити, лише показавши список до того, як вона почне заповнювати
 * порожні поля — інакше вона їх заповнить, а тоді побачить свою ж чернетку
 * внизу сторінки.
 *
 * Порожній список нічого не малює: у більшості випадків чернеток немає, і
 * картка «поки порожньо» коштувала б місця над формою щодня заради рідкісного
 * дня, коли вона щось скаже.
 */

/** Одна дія, яка може щось знищити, і рядок, до якого вона стосується. */
type Asking = { id: string; action: "open" | "remove" };

export function DraftList() {
  const drafts = useDrafts();
  const draft = useDraft();
  const read = useReadDraft();
  const remove = useDeleteDraft();
  const [asking, setAsking] = useState<Asking | null>(null);

  const rows = drafts.data ?? [];
  if (rows.length === 0) return null;

  // У формі щось написано, і воно не з цієї ж чернетки: відкрити іншу означало
  // б це стерти. Питаємо — саме заради цього питання чернетки й заводили.
  const typed = draftFilled(draft);

  const open = (row: DraftRow) => {
    read.mutate(row.id, {
      onSuccess: (detail) => {
        draft.load({ id: detail.id, body: detail.body });
        setAsking(null);
      },
    });
  };

  const click = (row: DraftRow) => {
    if (typed && draft.savedId !== row.id) return setAsking({ id: row.id, action: "open" });
    open(row);
  };

  return (
    <div className="grid gap-2">
      {rows.map((row) => {
        const question = asking?.id === row.id ? asking.action : null;
        const current = draft.savedId === row.id;

        return (
          <div
            className="flex items-center justify-between gap-3 rounded-md border px-3 py-2"
            key={row.id}
          >
            {question ? (
              <>
                <span className="min-w-0 flex-1 text-sm">
                  {question === "open"
                    ? "У формі є написане — замінити його цією чернеткою?"
                    : "Видалити чернетку? Написане в ній пропаде."}
                </span>
                <div className="flex shrink-0 gap-1">
                  <Button
                    size="sm"
                    variant={question === "remove" ? "destructive" : "default"}
                    disabled={read.isPending || remove.isPending}
                    onClick={() =>
                      question === "open"
                        ? open(row)
                        : remove.mutate(row.id, {
                            onSuccess: () => {
                              // Відкриту чернетку щойно прибрали: форма лишається
                              // як є, але зберігати її тепер нема куди — наступне
                              // «зберегти» заведе нову.
                              if (current) draft.patch({ savedId: null });
                              setAsking(null);
                            },
                          })
                    }
                  >
                    так
                  </Button>
                  <Button size="sm" variant="ghost" onClick={() => setAsking(null)}>
                    ні
                  </Button>
                </div>
              </>
            ) : (
              <>
                <button
                  className="min-w-0 flex-1 text-left"
                  disabled={read.isPending}
                  onClick={() => click(row)}
                  type="button"
                >
                  <div className="truncate text-sm font-medium">
                    {row.title || "без назви"}
                    {current && <span className="text-muted-foreground ml-2 text-xs">у формі</span>}
                  </div>
                  {row.hint && (
                    <div className="text-muted-foreground truncate text-xs">{row.hint}</div>
                  )}
                  <div className="text-muted-foreground text-xs">{fmt.stamp(row.updated_at)}</div>
                </button>

                <Button
                  aria-label="видалити чернетку"
                  size="icon-sm"
                  variant="ghost"
                  onClick={() => setAsking({ id: row.id, action: "remove" })}
                >
                  <TrashIcon />
                </Button>
              </>
            )}
          </div>
        );
      })}

      <ErrorNote error={read.error ?? remove.error} />
    </div>
  );
}
