import { ArrowLeftIcon } from "lucide-react";
import { Button, Card, CardContent, CardHeader, CardTitle, InfoTip } from "@/shared/ui";
import { useGoBack } from "@/shared/lib";
import { AssetProbe, AssetSets } from "@/features/manage-asset-sets";

/**
 * Бібліотека наборів: теки файлів з інструкцією, які кроки «Сцени» й
 * «Мініатюра» беруть самі. Зверху — перевірка назв на довільному тексті,
 * під нею — самі набори.
 */
export function LibraryPage() {
  const back = useGoBack();

  return (
    <>
      <div className="flex flex-wrap items-center gap-3">
        <Button variant="ghost" size="sm" onClick={back}>
          <ArrowLeftIcon />
          назад
        </Button>
        <div className="flex items-center gap-1">
          <h2 className="text-lg font-semibold">Бібліотека</h2>
          <InfoTip>
            Набори файлів — логотипи компаній і моделей, фото продуктів, знак каналу — з інструкцією для
            моделі. Які файли дати відео, вирішує сервер, а не модель: шукає назви файлів у назві, описі й
            сценарії й віддає лише знайдене. Сцени отримують файли в public/ відео разом із секундами, на
            яких назву вимовлено; мініатюра — референсами до шаблону OpenRouter. Модель вирішує тільки, як
            це показати. Набір — тека в library/, файли можна класти туди й руками.
          </InfoTip>
        </div>
      </div>

      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-1">
            Перевірка
            <InfoTip>
              Вставте назву, опис чи шматок сценарію — побачите, які файли з усіх наборів знайдуться і
              скільки разів. Ввімкнено набір чи ні, тут не важить.
            </InfoTip>
          </CardTitle>
        </CardHeader>
        <CardContent>
          <AssetProbe />
        </CardContent>
      </Card>

      <AssetSets />
    </>
  );
}
