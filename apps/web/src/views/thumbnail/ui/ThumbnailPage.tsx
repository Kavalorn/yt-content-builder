import { ArrowLeftIcon } from "lucide-react";
import { Button, Card, CardContent, CardHeader, CardTitle, InfoTip } from "@/shared/ui";
import { useGoBack } from "@/shared/lib";
import { ThumbForge } from "@/features/generate-thumb";
import { ImageLab } from "@/features/image-lab";
import { ThumbRefs } from "@/features/manage-thumb-refs";
import { ThumbCandidates } from "@/widgets/thumb-candidates";
import { AbHistory } from "@/widgets/ab-history";

/**
 * Пісочниця мініатюр.
 *
 * Той самий ланцюг, що в кроці 7: сервіс `apps/thumbs` малює серію кадрів Krea 2 Turbo
 * одним процесом. Різниць із кроком дві, і обидві навмисні.
 *
 * Перша: задачі немає. Промпт підбирають не мініатюрою, а серіями — спершу
 * треба намацати, як модель читає формулювання й де в неї ламаються літери, і
 * заводити заради цього відео задорого.
 *
 * Друга: розмір вибирається. У задачі мініатюра завжди 1280×720, бо інших
 * YouTube не приймає; тут можна глянути, як та сама сцена лягає в інше
 * співвідношення сторін — і скільки це коштує в токенах.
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
          <InfoTip>Пісочниця: та сама модель, що на кроці мініатюри, тільки без задачі.</InfoTip>
        </div>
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
            <CardTitle>Кадри</CardTitle>
          </CardHeader>
          <CardContent>
            <ThumbCandidates />
          </CardContent>
        </Card>
      </div>

      {/* Чужі моделі поруч із Krea: порівняти на тих самих промптах, перш ніж
          думати, чи пускати котрусь у крок мініатюри. */}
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
          заради теки з чотирьох картинок окремий екран немає за що. */}
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-1">
            Еталони стилю
            <InfoTip>
              На них дивиться Клод перед тим, як писати промпт у режимі «авто» на кроці мініатюри.
              Поки їх немає, стиль тримається лише словесним описом, і виходить гірше. Пісочниці
              вони не стосуються — тут промпт пишете ви.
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
