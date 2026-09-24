"use client";

import { useState } from "react";
import type { AnalyticsShare, AnalyticsTraffic } from "@/shared/api";
import { fmt } from "@/shared/lib";
import { BarList, InfoTip, Note, Segmented, type BarRow } from "@/shared/ui";

/**
 * Звідки приходять глядачі.
 *
 * Зліва — типи джерел: пошук, рекомендації, головна. Справа — що саме всередині
 * джерела: які запити привели з пошуку, з яких сайтів, поруч із якими відео нас
 * рекомендують. Друге без першого не має масштабу, перше без другого не каже,
 * що робити: «40 % з пошуку» — це про те, що назва працює; «remotion tutorial»
 * — про те, яку саме назву писати далі.
 */

const DETAILS = [
  { value: "search", label: "Запити" },
  { value: "external", label: "Сайти" },
  { value: "suggested", label: "Поруч із відео" },
] as const;

type Detail = (typeof DETAILS)[number]["value"];

const EMPTY: Record<Detail, string> = {
  search: "з пошуку YouTube переглядів не було",
  external: "із зовнішніх сайтів переглядів не було",
  suggested: "у рекомендаціях поруч з іншими відео не з'являлось",
};

/** Рядок переліку: частка — смугою, перегляди — числом, час — тихіше. */
const rowOf = (s: AnalyticsShare): BarRow => ({
  key: s.key,
  label: s.label,
  share: s.share,
  value: fmt.percent(s.share),
  aside: fmt.count(s.views),
  href: s.url ?? null,
  hint: `${fmt.whole(s.views)} переглядів · ${fmt.watch(s.minutes)}`,
});

export function TrafficSources({
  traffic,
  details = ["search", "external", "suggested"],
}: {
  traffic: AnalyticsTraffic | null;
  /** Які деталі показувати: на сторінці відео «поруч із відео» не забирається. */
  details?: Detail[];
}) {
  const [detail, setDetail] = useState<Detail>("search");

  if (!traffic) {
    return <Note className="text-xs">Джерела ще не забрано з Google.</Note>;
  }

  const options = DETAILS.filter((d) => details.includes(d.value));
  const rows = traffic[detail];

  return (
    <div className="grid gap-4 lg:grid-cols-2">
      <div className="bg-card grid content-start gap-3 rounded-lg border p-4">
        <div className="flex items-baseline justify-between gap-3">
          <h3 className="text-sm font-medium">Типи джерел</h3>
          <span className="text-muted-foreground text-xs">перегляди · частка</span>
        </div>
        <BarList rows={traffic.sources.map(rowOf)} limit={7} empty="переглядів не було" />
      </div>

      <div className="bg-card grid content-start gap-3 rounded-lg border p-4">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h3 className="flex items-center gap-1 text-sm font-medium">
            Що саме
            {detail === "search" && (
              <InfoTip>
                Частка — від усіх переглядів із пошуку. Google віддає 25 найбільших запитів.
              </InfoTip>
            )}
          </h3>
          {options.length > 1 && (
            <Segmented value={detail} onChange={setDetail} options={options} />
          )}
        </div>
        <BarList rows={rows.map(rowOf)} limit={8} empty={EMPTY[detail]} />
      </div>
    </div>
  );
}
