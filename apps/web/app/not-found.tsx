"use client";

import Link from "next/link";
import { Button } from "@/shared/ui";

/**
 * Адреса, якої немає.
 *
 * Трапляється рідко й майже завжди з однієї причини: посилання на задачу, яку
 * вже видалили разом із відео. Тому кнопка веде до списку, а не «назад»: назад
 * — це та сама мертва адреса.
 *
 * Сторінка клієнтська, як і всі інші: спільні компоненти інтерфейсу — Radix, а
 * він живе лише в браузері. Серверний варіант цієї сторінки валив би збірку —
 * що одного разу й зробив.
 */
export default function NotFound() {
  return (
    <div className="mx-auto max-w-2xl p-6 space-y-4">
      <h1 className="text-lg font-medium">Такої сторінки немає</h1>
      <p className="text-muted-foreground text-sm">
        Можливо, задачу видалили разом із відео, або адресу набрано вручну.
      </p>
      <Button asChild>
        <Link href="/">До списку задач</Link>
      </Button>
    </div>
  );
}
