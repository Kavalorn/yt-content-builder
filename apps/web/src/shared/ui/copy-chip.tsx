import { useEffect, useRef, useState } from "react";
import { CheckIcon, CopyIcon } from "lucide-react";
import { Button } from "./button";

/**
 * Покласти текст у буфер обміну.
 *
 * `navigator.clipboard` живе лише на захищеній сторінці — `https` або
 * `localhost`. Панель відкривають і з іншої машини в мережі по звичайному
 * `http`, і там його просто немає: тоді текст копіюється старим способом,
 * через тимчасове поле.
 */
async function copyText(value: string): Promise<void> {
  if (navigator.clipboard?.writeText) {
    await navigator.clipboard.writeText(value);
    return;
  }

  const area = document.createElement("textarea");
  area.value = value;
  area.setAttribute("readonly", "");
  area.style.position = "fixed";
  area.style.opacity = "0";
  document.body.append(area);
  area.select();
  try {
    if (!document.execCommand("copy")) throw new Error("браузер не дав скопіювати");
  } finally {
    area.remove();
  }
}

/** Спалах «скопійовано» — локальний: живе секунду й нікого більше не стосується. */
function useCopied() {
  const [copied, setCopied] = useState(false);
  const timer = useRef<ReturnType<typeof setTimeout>>(undefined);

  useEffect(() => () => clearTimeout(timer.current), []);

  const copy = (value: string) =>
    void copyText(value).then(() => {
      setCopied(true);
      clearTimeout(timer.current);
      timer.current = setTimeout(() => setCopied(false), 1200);
    });

  return { copied, copy };
}

/** Ідентифікатор сесії, який можна забрати в буфер. */
export function CopyChip({ label, value }: { label: string; value: string }) {
  const { copied, copy } = useCopied();

  return (
    <Button
      variant="outline"
      size="sm"
      className="font-mono text-xs"
      title={`${value} — натисніть, щоб скопіювати`}
      onClick={() => copy(value)}
    >
      {copied ? <CheckIcon className="text-primary" /> : <CopyIcon />}
      <span className="text-muted-foreground">{label}</span>
      {copied ? "скопійовано" : value.slice(0, 8)}
    </Button>
  );
}

/** Кнопка-значок: текст поруч уже видно, лишається забрати його в буфер. */
export function CopyButton({ value, label }: { value: string; label: string }) {
  const { copied, copy } = useCopied();

  return (
    <Button
      variant="ghost"
      size="icon-sm"
      title={copied ? "скопійовано" : label}
      aria-label={label}
      onClick={() => copy(value)}
    >
      {copied ? <CheckIcon className="text-primary" /> : <CopyIcon />}
    </Button>
  );
}
