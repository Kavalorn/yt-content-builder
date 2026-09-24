import { useState } from "react";
import { ChevronDownIcon } from "lucide-react";
import { Button, InfoTip, Note, Progress } from "@/shared/ui";
import { cn, fmt, useNow } from "@/shared/lib";
import type { QuotaState } from "@/shared/api";
import { useYouTubeQuota } from "../api/hooks";

/**
 * Скільки квоти YouTube лишилось на сьогодні.
 *
 * Стоїть у смужці каналу — тобто там же, де видно, КУДИ поїде відео, і там
 * же, де ця смужка вже показується вдруге: у панелі кроку публікації, просто
 * над кнопкою «Опублікувати». Друге місце й головне. Квота — єдина межа, яка
 * зупиняє готове відео за секунду до каналу, і дізнаватись про неї з відмови
 * Google означає дізнатись найдорожчим способом: після годин рендеру, з
 * натиснутою кнопкою.
 *
 * Два числа замість одного: одиниці й публікації. Одиниці — це те, чим міряє
 * Google, а «ще три відео» — те, чим міряє людина; 1600 за вивантаження
 * перекладає одне в друге, і робити цей переклад у голові щоразу немає за що.
 *
 * Час обнулення показується завжди, а не лише коли квота скінчилась. Він
 * тихоокеанський, тобто для Києва припадає на середину дня, і це знання
 * потрібне ДО того, як упертись: чекати до десятої ранку — нормальний план,
 * чекати «до півночі» — помилка на пів дня.
 *
 * Квота — проєкту Google Cloud, через який ходить канал. Спільний проєкт ділять
 * усі канали без свого, і про це сказано поруч із числами: інакше «вистачить на
 * шість» читалось би як шість для цього каналу.
 */

const percent = (q: QuotaState) => Math.min(100, Math.round((q.spent / Math.max(1, q.limit)) * 100));

const units = (n: number) => n.toLocaleString("uk-UA");

/** Множина для «публікації»: 1 публікація, 2 публікації, 5 публікацій. */
function uploads(n: number): string {
  const tail = n % 10;
  const teen = n % 100;
  if (tail === 1 && teen !== 11) return `${n} публікація`;
  if (tail >= 2 && tail <= 4 && (teen < 12 || teen > 14)) return `${n} публікації`;
  return `${n} публікацій`;
}

export function QuotaBar({ channel = null, className }: { channel?: string | null; className?: string }) {
  const [open, setOpen] = useState(false);
  const { data: quota } = useYouTubeQuota(channel);
  // Годинник іде тільки заради зворотного відліку, і півхвилини йому досить:
  // до обнулення години, а не секунди.
  const now = useNow(Boolean(quota), 30_000);

  if (!quota) return null;

  const enough = !quota.exhausted && quota.left >= quota.uploadCost;
  const tone = quota.exhausted ? "bad" : enough ? "ok" : "warn";
  const left = Math.max(0, quota.resetAt - now);

  return (
    <div className={cn("grid gap-2 rounded-lg border bg-sunken px-3 py-2.5", className)}>
      <div className="flex flex-wrap items-center gap-x-3 gap-y-1">
        <b className="flex items-center gap-1 text-sm">
          Квота YouTube
          <InfoTip>
            <p>
              {units(quota.limit)} одиниць на добу на проєкт Google Cloud, публікація коштує{" "}
              {units(quota.uploadCost)}. Обнуляється опівночі за тихоокеанським часом.
            </p>
            <p>
              Це наш власний підрахунок: залишку YouTube не віддає. Якщо тим самим проєктом
              користується ще щось, витрачено більше.
              {quota.since && ` Облік — з ${fmt.stamp(quota.since)}.`}
            </p>
          </InfoTip>
        </b>
        <span
          className="text-muted-foreground text-xs"
          title={
            quota.project
              ? "проєкт Google Cloud цього каналу — його квоту інші канали не чіпають"
              : "спільний проєкт із config.json — його квоту ділять усі канали без свого"
          }
        >
          {quota.project ? `свій проєкт №${quota.project}` : "спільний проєкт"}
        </span>

        <span className="font-mono text-xs tabular-nums">
          {units(quota.spent)} / {units(quota.limit)}
        </span>

        <span
          className={cn(
            "text-xs",
            tone === "ok" && "text-muted-foreground",
            tone === "warn" && "text-warning",
            tone === "bad" && "text-destructive",
          )}
        >
          {quota.exhausted
            ? "вичерпано — Google відмовляє до обнулення"
            : enough
              ? `вистачить ще на ${uploads(quota.uploadsLeft)}`
              : `на публікацію (${units(quota.uploadCost)}) вже не вистачить`}
        </span>

        <Button
          variant="ghost"
          size="sm"
          className="ml-auto"
          onClick={() => setOpen(!open)}
          title="на що пішли одиниці сьогодні"
        >
          На що пішла
          <ChevronDownIcon className={cn("size-3 transition-transform", open && "rotate-180")} />
        </Button>
      </div>

      <Progress
        value={percent(quota)}
        className={cn(
          "h-1.5",
          tone === "warn" && "[&>*]:bg-warning",
          tone === "bad" && "[&>*]:bg-destructive",
        )}
      />

      <Note className="text-xs">
        обнулиться о {fmt.hhmm(quota.resetAt)}, через {fmt.span(left / 1000)}
      </Note>

      {open && <Spending quota={quota} />}
    </div>
  );
}

/**
 * На що саме пішли одиниці.
 *
 * Список — не звіт, а відповідь на одне питання: «чому вже 3300, я ж
 * публікував одне відео». Тому в рядку стоїть назва відео, а не ендпоінт, і
 * тому ж дрібні витрати не ховаються — саме з них складається різниця між
 * нашим підрахунком і тим, що насправді порахував Google.
 */
function Spending({ quota }: { quota: QuotaState }) {
  return (
    <div className="grid gap-2 border-t pt-2">
      {quota.entries.length === 0 ? (
        <Note className="text-xs">Сьогодні до YouTube ще не зверталися.</Note>
      ) : (
        <div className="max-h-56 overflow-y-auto">
          <table className="w-full text-xs">
            <tbody>
              {quota.entries.map((e) => (
                <tr key={e.id} className="align-baseline">
                  <td className="text-muted-foreground py-0.5 pr-3 font-mono whitespace-nowrap">
                    {fmt.hhmm(e.ts)}
                  </td>
                  <td className="py-0.5 pr-3">
                    {e.label}
                    {e.note && <span className="text-muted-foreground"> · {e.note}</span>}
                  </td>
                  <td className="py-0.5 text-right font-mono tabular-nums">
                    {e.cost ? units(e.cost) : "—"}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      {quota.history.length > 0 && (
        <Note className="text-xs">
          Попередні доби:{" "}
          {quota.history.map((h) => `${h.day.slice(5)} — ${units(h.spent)}`).join(" · ")}
        </Note>
      )}
    </div>
  );
}
