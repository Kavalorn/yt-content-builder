import { ArrowLeftIcon } from "lucide-react";
import { Button, Card, CardContent, CardHeader, CardTitle } from "@/shared/ui";
import { useGoBack } from "@/shared/lib";
import { TrackForge } from "@/features/generate-track";
import { TrackLibrary } from "@/widgets/track-library";

/**
 * Другий і останній екран: бібліотека підкладок.
 *
 * Її винесено з бічної колонки, бо там вона займала півформи заради дії, яку
 * роблять раз на кілька відео: треки живуть довше за задачі, і поратись із
 * ними логічніше окремо від створення нової.
 */
export function MusicPage() {
  const back = useGoBack();

  return (
    <>
      <div className="flex flex-wrap items-center gap-3">
        <Button variant="ghost" size="sm" onClick={back}>
          <ArrowLeftIcon />
          назад
        </Button>
        <h2 className="text-lg font-semibold">Музична бібліотека</h2>
        <span className="text-muted-foreground text-xs">Ace-Step · outputs</span>
      </div>

      <div className="grid items-start gap-5 lg:grid-cols-[minmax(0,420px)_minmax(0,1fr)]">
        <Card>
          <CardHeader>
            <CardTitle>Новий трек</CardTitle>
          </CardHeader>
          <CardContent>
            <TrackForge />
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle>Каталог</CardTitle>
          </CardHeader>
          <CardContent>
            <TrackLibrary />
          </CardContent>
        </Card>
      </div>
    </>
  );
}
