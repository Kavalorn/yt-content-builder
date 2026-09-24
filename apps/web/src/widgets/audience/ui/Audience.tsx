import type { AnalyticsAudience, AnalyticsPart, AnalyticsShare } from "@/shared/api";
import { fmt } from "@/shared/lib";
import { BarList, InfoTip, Note, type BarRow } from "@/shared/ui";

/**
 * Хто дивиться: звідки, якого віку, з чого, підписані чи ні.
 *
 * Вік і стать Google віддає лише частками і лише тоді, коли глядачів
 * достатньо, щоб їх не можна було впізнати поіменно; на малому каналі цих
 * чисел може не бути зовсім — і про це сказано словами.
 *
 * Підписані й ні — окремою карткою, бо тут важлива не лише частка, а й
 * скільки кожна група дивиться: якщо підписані досиджують удвічі довше, відео
 * тримає своїх, а чужих — ні.
 */

const shareRow = (s: AnalyticsShare): BarRow => ({
  key: s.key,
  label: s.label,
  share: s.share,
  value: fmt.percent(s.share),
  aside: s.avgViewPct != null ? `дивляться ${fmt.percent(s.avgViewPct)}` : undefined,
  hint: `${fmt.whole(s.views)} переглядів · ${fmt.watch(s.minutes)}`,
});

const partRow = (p: AnalyticsPart): BarRow => ({
  key: p.key,
  label: p.label,
  share: p.share,
  value: fmt.percent(p.share),
});

function Card({ title, note, children }: { title: string; note?: string; children: React.ReactNode }) {
  return (
    <div className="bg-card grid content-start gap-3 rounded-lg border p-4">
      <div className="flex items-baseline justify-between gap-3">
        <h3 className="text-sm font-medium">{title}</h3>
        {note && <span className="text-muted-foreground text-xs">{note}</span>}
      </div>
      {children}
    </div>
  );
}

export function Audience({ audience }: { audience: AnalyticsAudience | null }) {
  if (!audience) return <Note className="text-xs">Аудиторію ще не забрано з Google.</Note>;

  const demographics = audience.ages.length > 0 || audience.genders.length > 0;

  return (
    <div className="grid gap-4 md:grid-cols-2">
      <Card title="Країни" note="частка переглядів">
        <BarList rows={audience.countries.map(shareRow)} limit={6} empty="переглядів не було" />
      </Card>

      <Card title="Вік і стать" note="частка глядачів">
        {demographics ? (
          <div className="grid gap-4">
            <BarList rows={audience.ages.map(partRow)} limit={7} />
            <BarList rows={audience.genders.map(partRow)} limit={3} />
          </div>
        ) : (
          <Note className="flex items-center gap-1 text-xs">
            Google не показує — замало глядачів
            <InfoTip>
              Вік і стать з'являються, коли глядачів за проміжок достатньо, щоб їх не можна було
              впізнати поіменно.
            </InfoTip>
          </Note>
        )}
      </Card>

      <Card title="Пристрої" note="частка переглядів">
        <BarList rows={audience.devices.map(shareRow)} limit={5} empty="переглядів не було" />
      </Card>

      <Card title="Підписані й ні" note="частка переглядів">
        <BarList rows={audience.subscribed.map(shareRow)} limit={2} empty="переглядів не було" />
      </Card>
    </div>
  );
}
