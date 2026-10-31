import { Card, CardContent, CardHeader, CardTitle, InfoTip } from "@/shared/ui";
import { EnhanceForm, FragmentList, MasteringPanel } from "@/features/voice-enhance";

/**
 * Пісочниця «Покращення голосу»: свій запис із мікрофона чи готову озвучку
 * Qwen3-TTS проганяють через локальну модель speech enhancement і слухають
 * той самий фрагмент до й після. До конвеєра відео це поки не підключено —
 * спершу треба почути, яка модель того варта.
 */
export function EnhancePage() {
  return (
    <>
      <div className="flex items-center gap-1">
        <h2 className="text-lg font-semibold">Покращення голосу</h2>
        <InfoTip>
          Локальні моделі speech enhancement на відеокарті. Джерело — свій запис, еталон голосу чи
          фінал озвучки Qwen3-TTS; прогін вирізає фрагмент і кладе поруч результат. Файли — у даних
          сервісу enhance (config.json → services.enhance.data).
        </InfoTip>
      </div>

      <div className="grid items-start gap-5 lg:grid-cols-[minmax(0,440px)_minmax(0,1fr)]">
        <div className="grid gap-5">
          <Card>
            <CardHeader>
              <CardTitle>Прогін</CardTitle>
            </CardHeader>
            <CardContent>
              <EnhanceForm />
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-1">
                Мастеринг
                <InfoTip>
                  Обробка результату моделі (чи його «гучності») — варіант «студія» в рядках результатів.
                  Порядок: зріз низу, тиша між фразами, підрізання еквалайзера, щільність (компресор),
                  підйоми еквалайзера, де-есер, зріз верху, а тоді гучність до цілі й лімітер піків на −1 дБ
                  (зрізає не більше 2 дБ). Налаштування одні на всю пісочницю; «студія»,
                  що звучить у рядку, перераховується сама, щойно повзунок відпустили, — і грає з того ж
                  місця.
                </InfoTip>
              </CardTitle>
            </CardHeader>
            <CardContent>
              <MasteringPanel />
            </CardContent>
          </Card>
        </div>

        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-1">
              Результати
              <InfoTip>
                Рядок — один фрагмент запису, кнопки під повзунком — його варіанти: оригінал і кожна
                модель як є, з вирівняною гучністю та після мастерингу («студія»; стрілка — зроблена
                іншими налаштуваннями й уже перераховується). Перемикання міняє звук на тому самому місці. Пунктир
                — варіанта ще немає: клік його робить (нова модель — одразу з вирівняною гучністю, а
                «+ гучність» до готової моделі — лише ffmpeg, без моделі). Усі варіанти грають однаково
                голосно — приглушені до найтихішого за LUFS, інакше голосніший здавався б кращим лише
                тому, що голосніший. Файли на диску лишаються як є; завантажується те, що звучить.
              </InfoTip>
            </CardTitle>
          </CardHeader>
          <CardContent>
            <FragmentList />
          </CardContent>
        </Card>
      </div>
    </>
  );
}
