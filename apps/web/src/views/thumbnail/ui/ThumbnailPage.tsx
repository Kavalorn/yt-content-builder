import { ArrowLeftIcon } from "lucide-react";
import { Button, Card, CardContent, CardHeader, CardTitle, InfoTip } from "@/shared/ui";
import { useGoBack } from "@/shared/lib";
import { ImageLab } from "@/features/image-lab";
import { ThumbRefs } from "@/features/manage-thumb-refs";
import { ThumbStepSettings } from "@/features/thumb-step-settings";
import { AbHistory } from "@/widgets/ab-history";

/**
 * Мініатюри поза задачею.
 *
 * Зверху — пісочниця моделей картинок OpenRouter: промпт підбирають серіями й
 * порівнюють моделі на ньому, перш ніж заводити відео. Під нею — еталони,
 * які пісочниця дає моделям референсами, і історія A/B-тестів: єдина
 * сторінка, де мова про мініатюри взагалі, тож їм тут і місце.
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
            Пісочниця моделей картинок OpenRouter, еталони-референси для неї й історія A/B-тестів.
          </InfoTip>
        </div>
      </div>

      {/* Як крок 7 малює мініатюри нових задач. Шаблони складають і пробують
          у пісочниці одразу під цим. */}
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-1">
            Крок мініатюри
            <InfoTip>
              Шаблон — рецепт кроку 7: модель, промпт зі змінними задачі, референси й розмір. Складають
              і пробують його в пісочниці нижче, панеллю «Шаблон» над полями.
            </InfoTip>
          </CardTitle>
        </CardHeader>
        <CardContent>
          <ThumbStepSettings />
        </CardContent>
      </Card>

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

      {/* Еталони — бібліотека референсів для пісочниці вище: моделі картинок
          бачать їх самі, без переказу словами. */}
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-1">
            Еталони стилю
            <InfoTip>
              Готові референси для моделей картинок у пісочниці вище: приклади мініатюр каналу й
              те, що має стояти в кадрі. Модель бачить їх напряму. Файли — у теці thumb-refs.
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
