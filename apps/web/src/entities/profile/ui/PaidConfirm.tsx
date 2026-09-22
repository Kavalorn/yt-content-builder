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
  return (
    <Dialog open={model !== null} onOpenChange={(open) => !open && onCancel()}>
      <DialogContent className="max-w-md">
        <DialogHeader>
          <DialogTitle>Це платна модель</DialogTitle>
          <DialogDescription>
            {model?.title} ({model?.id}) — ${model?.price.input} за мільйон вхідних токенів і $
            {model?.price.output} за вихідні. Рахунок піде на ваш ключ {model?.provider}.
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
