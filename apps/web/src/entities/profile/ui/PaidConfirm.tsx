"use client";

import type { ModelInfo } from "@/shared/api";
import {
  Button,
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/shared/ui";

/**
 * Питання перед платною моделлю.
 *
 * Безкоштовні моделі вибираються одним клацанням, і так і має бути. Платна ж
 * відрізняється від них не якістю, а тим, що після вибору мовчки починає
 * витрачати гроші — про таке питають прямо, з ціною в тексті.
 *
 * Підписка Claude і Groq сюди не потрапляють: перша вже оплачена, у другого
 * безкоштовний тариф. Питання, на яке завжди відповідають «так», перестають
 * читати — а тоді воно не захищає ні від чого.
 *
 * Виняток — модель Claude поза підпискою: на Pro так ходить Fable. Ключа там
 * немає, а гроші є — usage credits, — і сказати про це треба саме так, а не
 * «рахунок піде на ваш ключ».
 */
export function PaidConfirm({
  model,
  onCancel,
  onConfirm,
}: {
  model: ModelInfo | null;
  onCancel: () => void;
  onConfirm: () => void;
}) {
  const known = model !== null && model.price.input >= 0;
  return (
    <Dialog open={model !== null} onOpenChange={(open) => !open && onCancel()}>
      <DialogContent className="max-w-md">
        <DialogHeader>
          <DialogTitle>{model?.credits ? "Ця модель — поза підпискою" : "Це платна модель"}</DialogTitle>
          <DialogDescription>
            {model?.credits ? (
              <>
                {model.title} ({model.id}) не входить у вашу підписку: кожен виклик списується з
                usage credits — окремих грошей понад місячну плату.
                {known &&
                  ` За цінами API це $${model.price.input} за мільйон вхідних токенів і $${model.price.output} за вихідні.`}
              </>
            ) : (
              <>
                {model?.title} ({model?.id}) — ${model?.price.input} за мільйон вхідних токенів і $
                {model?.price.output} за вихідні. Рахунок піде на ваш ключ {model?.provider}.
              </>
            )}
          </DialogDescription>
        </DialogHeader>
        <DialogFooter>
          <Button variant="ghost" onClick={onCancel}>
            Скасувати
          </Button>
          <Button onClick={onConfirm}>Так, використати</Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
