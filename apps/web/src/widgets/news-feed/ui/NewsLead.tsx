import type { NewsBoard } from "@/shared/api";
import { InfoTip, Note } from "@/shared/ui";

/**
 * Власне випередження, виміряне на своїх даних.
 *
 * Єдине чесне число про всю цю затію, і воно з'являється не одразу: щоб його
 * порахувати, потрібні новини, які вже перетворились на відео в ніші. Поки
 * таких мало, показуємо, скільки саме, а не округлюємо натяк до факту.
 */
export function NewsLead({ board }: { board: NewsBoard }) {
  if (board.channels === 0) {
    return (
      <Note className="flex items-center gap-1 text-sm">
        Немає каналів ніші — міряти нема з чим
        <InfoTip>
          Стрічка працює, але колонка «чи вже зняли» поки що завжди каже «ніхто», бо порівнювати
          нема з ким.
        </InfoTip>
      </Note>
    );
  }

  if (board.lead.samples === 0) {
    return (
      <Note className="flex items-center gap-1 text-sm">
        Ще не з чого рахувати
        <InfoTip>
          Жодна новина зі стрічки ще не перетворилась на відео в ніші. Число з'явиться саме — за
          кілька тижнів.
        </InfoTip>
      </Note>
    );
  }

  return (
    <div className="grid gap-2">
      <div className="flex items-baseline gap-2">
        <b className="font-mono text-2xl">{board.lead.medianDays}</b>
        <span className="text-muted-foreground text-sm">
          днів медіанного випередження над відео
        </span>
      </div>
      <Note className={board.lead.samples < 10 ? "text-warning flex items-center gap-1 text-xs" : "flex items-center gap-1 text-xs"}>
        {board.lead.samples} {board.lead.samples === 1 ? "випадок" : "випадків"}
        {board.lead.samples < 10 && " — ще натяк, не статистика"}
        <InfoTip>Випадки, коли новина зі стрічки згодом стала відео в ніші.</InfoTip>
      </Note>
    </div>
  );
}
