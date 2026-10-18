import { useEffect } from "react";
import { Card, CardContent, CardHeader, CardTitle, InfoTip, Note, TabPanel } from "@/shared/ui";
import { PeopleAccounts, PeopleFeed } from "@/widgets/people-feed";
import { usePeopleFeed, useTrendsScreen } from "../model/screen";

/**
 * Вкладка «Люди» — що пишуть ті, хто задає тон у ніші. Поки лише X.
 *
 * Додана 2026-10-18 на прохання: стежити за Karpathy й іншими людьми про ШІ,
 * не відкриваючи X.
 */

export function PeopleTip() {
  return (
    <InfoTip>
      <p>Свіжі пости людей зі списку каналу — поки з X.</p>
      <p>Дзвіночок біля людини — її нові пости приходять у Telegram (бот — у налаштуваннях).</p>
      <p>Вікно, відбір і сторінка запам'ятовуються.</p>
    </InfoTip>
  );
}

export function PeoplePanel({ id }: { id: string }) {
  const filters = useTrendsScreen((s) => s.people);
  const patch = useTrendsScreen((s) => s.patchPeople);
  const { data: board, isLoading, isPlaceholderData } = usePeopleFeed();

  // Збережена людина могла зникнути — прибрали її чи перемкнули канал.
  const stale =
    board !== undefined &&
    !isPlaceholderData &&
    Boolean(filters.accountId) &&
    !board.accounts.some((a) => a.id === filters.accountId);
  useEffect(() => {
    if (stale) patch({ accountId: null });
  }, [stale, patch]);

  return (
    <TabPanel
      id={id}
      value="people"
      className="grid items-start gap-5 lg:grid-cols-[minmax(0,1fr)_minmax(0,360px)]"
    >
      <PeopleFeed board={board} filters={filters} onFilters={patch} loading={isLoading} updating={isPlaceholderData} />

      <Card>
        <CardHeader>
          <CardTitle>Люди</CardTitle>
        </CardHeader>
        <CardContent>
          {board ? (
            <PeopleAccounts
              board={board}
              selected={filters.accountId ?? null}
              onSelect={(accountId) => patch({ accountId })}
            />
          ) : (
            <Note>читаю список…</Note>
          )}
        </CardContent>
      </Card>
    </TabPanel>
  );
}
