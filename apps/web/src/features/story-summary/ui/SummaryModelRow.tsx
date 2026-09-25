"use client";

import type { ProfilesPayload } from "@/shared/api";
import { ErrorNote, InfoTip } from "@/shared/ui";
import { useSaveSummaryModel, useSummaryModel } from "@/entities/news";
import { ProfileRows } from "@/entities/profile";
import { useDefaults } from "@/entities/settings";

/**
 * Модель короткого змісту — у налаштуваннях, тим самим рядком, що й моделі задач.
 *
 * Рядок той самий навмисно: ціна, придатність і питання перед платною
 * моделлю мусять виглядати й працювати однаково, де б модель не вибирали.
 * Наборів тут немає — вони про чотири кроки відео, а не про новини.
 */
export function SummaryModelRow() {
  const { data: current } = useSummaryModel();
  const { data: catalog } = useDefaults();
  const save = useSaveSummaryModel();

  if (!current || !catalog) return null;

  const choice = { provider: current.provider, model: current.model, effort: null };
  const payload: ProfilesPayload = {
    profiles: { summary: { ...choice, overridden: false } },
    presets: [],
    titles: { summary: "Новини" },
    abilities: { summary: "text" },
    efforts: catalog.efforts,
    models: catalog.models,
    providers: catalog.providers,
    pricedAt: catalog.pricedAt,
  };

  return (
    <div className="grid gap-2">
      <span className="flex items-center gap-1">
        <span className="text-sm font-medium">Модель короткого змісту</span>
        <InfoTip>
          <p>
            Складає зміст за кнопкою «коротко» біля новини в «Раніше за відео»: сервер скачує
            статтю, модель пише суть, кілька пунктів і оцінку під канал. Інструментів у неї немає —
            лише текст.
          </p>
          <p>
            Змінити можна й у самій картці змісту. Підписка Claude тут та сама, що й для відео, — і
            ліміти в них спільні.
          </p>
        </InfoTip>
      </span>

      <ProfileRows
        payload={payload}
        value={{ summary: choice }}
        disabled={save.isPending}
        withEffort={false}
        onChange={(_, next, confirmedPaid) =>
          save.mutate({ provider: next.provider, model: next.model, confirmPaid: confirmedPaid || undefined })
        }
      />

      <ErrorNote error={save.error} />
    </div>
  );
}
