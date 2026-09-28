import { ArrowLeftIcon } from "lucide-react";
import { Button, Card, CardContent, CardHeader, CardTitle, InfoTip } from "@/shared/ui";
import { useGoBack } from "@/shared/lib";
import { VoiceLab } from "@/features/voice-lab";

/**
 * Голос поза задачею: пісочниця моделей мовлення OpenRouter. Тут слухають,
 * як текст каналу звучить у різних моделях і голосах, — зокрема голосом
 * самого каналу в моделях, що вміють клонувати.
 */
export function VoicePage() {
  const back = useGoBack();

  return (
    <>
      <div className="flex flex-wrap items-center gap-3">
        <Button variant="ghost" size="sm" onClick={back}>
          <ArrowLeftIcon />
          назад
        </Button>
        <div className="flex items-center gap-1">
          <h2 className="text-lg font-semibold">Голос</h2>
          <InfoTip>
            Пісочниця моделей мовлення OpenRouter. Озвучка відео, як і раніше, йде локальною моделлю
            (крок 2) — тут лише пробують і порівнюють голоси.
          </InfoTip>
        </div>
      </div>

      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-1">
            Моделі OpenRouter
            <InfoTip>
              Моделі з каталогу OpenRouter, що озвучують текст. Зірочка піднімає модель нагору списку.
              Кожен запис — платний запит із ключем OpenRouter, тому сторінка нічого не генерує сама,
              лише кнопкою.
            </InfoTip>
          </CardTitle>
        </CardHeader>
        <CardContent>
          <VoiceLab />
        </CardContent>
      </Card>
    </>
  );
}
