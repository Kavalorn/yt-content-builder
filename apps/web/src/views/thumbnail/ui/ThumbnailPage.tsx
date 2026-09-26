import { ArrowLeftIcon } from "lucide-react";
import { Button, Card, CardContent, CardHeader, CardTitle, InfoTip } from "@/shared/ui";
import { useGoBack } from "@/shared/lib";
import { ImageLab } from "@/features/image-lab";
import { ThumbRefs } from "@/features/manage-thumb-refs";
import { AbHistory } from "@/widgets/ab-history";

/**
 * Мініатюри поза задачею.
 *
 * Зверху — пісочниця моделей картинок OpenRouter: промпт підбирають серіями й
 * порівнюють моделі на ньому, перш ніж заводити відео. Під нею — еталони
 * стилю для кроку 7 і історія A/B-тестів: єдина сторінка, де мова про
 * мініатюри взагалі, тож їм тут і місце.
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
        <div className="flex items-center gap-1">
          <h2 className="text-lg font-semibold">Мініатюри</h2>
          <InfoTip>
            Пісочниця моделей картинок OpenRouter, еталони стилю для кроку мініатюри й історія
            A/B-тестів.
          </InfoTip>
        </div>
      </div>

      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-1">
            Моделі OpenRouter
            <InfoTip>
              Пісочниця моделей картинок з каталогу OpenRouter. Зірочка піднімає модель нагору
              списку. Кожен кадр — платний запит із ключем OpenRouter, тому сторінка нічого не
              генерує сама, лише кнопкою.
            </InfoTip>
          </CardTitle>
        </CardHeader>
        <CardContent>
          <ImageLab />
        </CardContent>
      </Card>

      {/* Еталони — не про пісочницю, а про крок 7 у режимі «авто». Живуть вони
          все ж тут: це єдина сторінка, де мова про мініатюри взагалі, а заводити
          заради теки з чотирьох картинок окремий екран немає за що. Пісочниця
          бере їх референсами. */}
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-1">
            Еталони стилю
            <InfoTip>
              На них дивиться Клод перед тим, як писати промпт у режимі «авто» на кроці мініатюри.
              Поки їх немає, стиль тримається лише словесним описом, і виходить гірше. У пісочниці
              вище вони — готові референси для моделей, що їх беруть.
            </InfoTip>
          </CardTitle>
        </CardHeader>
        <CardContent>
          <ThumbRefs />
        </CardContent>
      </Card>

      {/* Що з наборів для тесту лишилось на відео — історія того, яка
          мініатюра й назва працюють на каналі. */}
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-1">
            A/B-тести
            <InfoTip>
              Набори, з якими відео виходили в тест YouTube Studio, і те, що лишилось на відео
              після тесту: через два тижні після позначки «Тест запущено» панель сама дивиться,
              яка назва й мініатюра стоять на відео. «Не з набору» — там стоїть щось інше.
            </InfoTip>
          </CardTitle>
        </CardHeader>
        <CardContent>
          <AbHistory />
        </CardContent>
      </Card>
    </>
  );
}
