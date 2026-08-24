import { ArrowLeftIcon } from "lucide-react";
import { Button, Card, CardContent, CardHeader, CardTitle } from "@/shared/ui";
import { useGoBack } from "@/shared/lib";
import { ThumbForge } from "@/features/generate-thumb";
import { ThumbCandidates } from "@/widgets/thumb-candidates";

/**
 * Пісочниця мініатюр.
 *
 * Той самий ланцюг, що в кроці 7, тільки без задачі: заголовок, фон від моделі,
 * кадр від Remotion. Потрібна вона рівно для того, щоб підбирати макет і
 * формулювання, не запускаючи багатогодинний конвеєр і не чекаючи, поки дійде
 * черга до сьомого кроку.
 *
 * Композицію пише Клод, малює Remotion — генерації картинок у цьому ланцюзі немає.
 */
export function ThumbnailPage() {
  const back = useGoBack();

  return (
    <>
      <div className="flex flex-wrap items-center gap-3">
        <Button variant="ghost" size="sm" onClick={back}>
          <ArrowLeftIcon />
          назад
        </Button>
        <h2 className="text-lg font-semibold">Мініатюри</h2>
        <span className="text-muted-foreground text-xs">
          пісочниця: те саме, що крок 7, тільки без задачі
        </span>
      </div>

      <div className="grid items-start gap-5 lg:grid-cols-[minmax(0,420px)_minmax(0,1fr)]">
        <Card>
          <CardHeader>
            <CardTitle>Прогін</CardTitle>
          </CardHeader>
          <CardContent>
            <ThumbForge />
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle>Кандидати</CardTitle>
          </CardHeader>
          <CardContent>
            <ThumbCandidates />
          </CardContent>
        </Card>
      </div>
    </>
  );
}
