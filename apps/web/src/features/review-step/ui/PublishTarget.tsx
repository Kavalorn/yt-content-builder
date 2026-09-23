import type { YouTubeChannel } from "@/shared/api";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/shared/ui";
import { ChannelBar, ChannelLabel, useYouTube } from "@/entities/youtube";

/**
 * Куди поїде саме це відео — і можливість передумати, поки воно не поїхало.
 *
 * Канал задачі, а не обраний: відео заводили для конкретного каналу, і
 * перемикач у шапці його не переносить. Перенести можна тут, свідомо, — і
 * разом із каналом у описі зміниться ділова пошта.
 *
 * Вибір з'являється лише тоді, коли є з чого вибирати: з одним каналом це був
 * би список з одного пункту.
 */
export function PublishTarget({
  channel,
  busy,
  onMove,
}: {
  channel: YouTubeChannel | null | undefined;
  busy: boolean;
  onMove: (channelId: string) => void;
}) {
  const { data: status } = useYouTube();
  const channels = status?.channels ?? [];

  return (
    <div className="grid gap-2">
      {channel && channels.length > 1 && (
        <div className="flex flex-wrap items-center gap-2">
          <span className="text-muted-foreground text-sm">Відео для каналу</span>
          <Select
            value={channel.id}
            disabled={busy}
            onValueChange={(id) => {
              if (id !== channel.id) onMove(id);
            }}
          >
            <SelectTrigger className="h-auto w-auto min-w-64 py-1.5">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              {channels.map((c) => (
                <SelectItem key={c.id} value={c.id}>
                  <ChannelLabel channel={c} size="sm" />
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>
      )}

      <ChannelBar channel={channel} />
    </div>
  );
}
