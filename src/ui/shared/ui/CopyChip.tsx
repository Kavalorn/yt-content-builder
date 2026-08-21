import { useEffect, useRef, useState } from "react";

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
    <button
      type="button"
      className="chip"
      title={`${value} — натисніть, щоб скопіювати`}
      onClick={() => {
        void navigator.clipboard.writeText(value).then(() => {
          setCopied(true);
          timer.current = setTimeout(() => setCopied(false), 1200);
        });
      }}
    >
      {label} <b>{copied ? "скопійовано" : value.slice(0, 8)}</b>
    </button>
  );
}
