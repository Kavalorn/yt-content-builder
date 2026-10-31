import { ArrowLeftIcon } from "lucide-react";
import { Button, Card, CardContent, CardHeader, CardTitle, InfoTip } from "@/shared/ui";
import { useGoBack } from "@/shared/lib";
import { VoiceAnchors } from "@/features/manage-voices";
import { VoiceLab } from "@/features/voice-lab";

/**
 * Голос поза задачею. Зверху — голоси локальної озвучки: ними говорить крок 2,
 * і сюди ж додають новий зі свого запису. Нижче — пісочниця моделей мовлення:
 * локальна Qwen3-TTS і каталог OpenRouter. Тут слухають, як текст каналу
 * звучить у різних моделях і голосах, — зокрема голосом самого каналу.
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
            Голоси локальної озвучки (крок 2) і пісочниця моделей мовлення — локальної Qwen3-TTS та
            OpenRouter, — де пробують і порівнюють голоси на одному тексті.
          </InfoTip>
        </div>
      </div>

      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-1">
            Голоси озвучки
            <InfoTip>
              Голос, на який спирається Qwen3-TTS, озвучуючи сценарій: модель бере з еталонного запису тембр,
              манеру й темп і тримає їх у кожному чанку. Голос обирають у задачі; новий з&apos;являється там
              одразу після додавання. Текст запису виправляють будь-якому голосу. Вбудовані голоси й типовий
              із config.json не перейменовуються й не прибираються, а голос задачі, що ще в роботі, не
              змінюється взагалі.
            </InfoTip>
          </CardTitle>
        </CardHeader>
        <CardContent>
          <VoiceAnchors />
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-1">
            Моделі мовлення
            <InfoTip>
              Зверху — локальна Qwen3-TTS, якою озвучується відео: безкоштовно, на відеокарті, голосом із
              «Голосів озвучки». Під нею — каталог OpenRouter; зірочка піднімає модель нагору списку, а
              кожен запис там — платний запит із ключем OpenRouter. Сама сторінка нічого не генерує, лише
              кнопкою.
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
