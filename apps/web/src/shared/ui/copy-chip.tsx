import { useEffect, useRef, useState } from "react";
import { CheckIcon, CopyIcon } from "lucide-react";
import { Button } from "./button";

/**
 * Ідентифікатор сесії, який можна забрати в буфер.
 *
 * Стан тут локальний свідомо: спалах «скопійовано» живе секунду й нікого
 * більше не стосується.
 */
export function CopyChip({ label, value }: { label: string; value: string }) {
  const [copied, setCopied] = useState(false);
  const timer = useRef<ReturnType<typeof setTimeout>>(undefined);

  useEffect(() => () => clearTimeout(timer.current), []);

  return (
    <Button
      variant="outline"
      size="sm"
      className="font-mono text-xs"
      title={`${value} — натисніть, щоб скопіювати`}
      onClick={() => {
        void navigator.clipboard.writeText(value).then(() => {
          setCopied(true);
          timer.current = setTimeout(() => setCopied(false), 1200);
        });
      }}
    >
      {copied ? <CheckIcon className="text-primary" /> : <CopyIcon />}
      <span className="text-muted-foreground">{label}</span>
      {copied ? "скопійовано" : value.slice(0, 8)}
    </Button>
  );
}
