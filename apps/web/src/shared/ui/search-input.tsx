"use client";

import { SearchIcon, XIcon } from "lucide-react";
import { useEffect, useRef, useState } from "react";
import { cn } from "@/shared/lib";
import { Note } from "./note";

/** Скільки чекати після останньої літери: слово набирають, а не шукають кожну. */
const DELAY = 300;

const TYPING = new Set(["INPUT", "TEXTAREA", "SELECT"]);

/**
 * Поле пошуку в рядку керування: вузьке, поки ним не користуються.
 *
 * Розширюється, коли в ньому курсор або запит. Ставлять його перед ручками
 * праворуч рядка — тоді воно росте ліворуч, у вільне місце, і решта ручок під
 * мишею не з'їжджає. Активний запит видно й здалеку: підсвічена рамка і
 * скільки знайдено.
 *
 * Запит іде не на кожну літеру, а коли людина спинилась: пошук на сервері, і
 * п'ять відповідей на одне слово приїжджали б уже не до набраного. Хрестик і
 * Esc очищають одразу. «/» з будь-якого місця сторінки ставить курсор сюди.
 *
 * `value` ззовні може змінитись і без поля — тоді поле бере нове, але лише
 * якщо це не його ж запит, що повернувся: інакше літера, набрана за ці триста
 * мілісекунд, зникла б.
 */
export function SearchInput({
  value,
  onChange,
  count,
  placeholder = "пошук",
  className,
  "aria-label": label = "Пошук",
}: {
  value: string;
  onChange: (next: string) => void;
  /** Скільки знайдено за поточним запитом; видно, поки запит активний. */
  count?: number;
  placeholder?: string;
  className?: string;
  "aria-label"?: string;
}) {
  const [text, setText] = useState(value);
  const [focused, setFocused] = useState(false);
  const input = useRef<HTMLInputElement>(null);
  const sent = useRef(value);
  const emit = useRef(onChange);
  useEffect(() => {
    emit.current = onChange;
  });

  useEffect(() => {
    if (value === sent.current) return;
    sent.current = value;
    setText(value);
  }, [value]);

  useEffect(() => {
    if (text.trim() === sent.current.trim()) return;
    const timer = setTimeout(() => {
      sent.current = text;
      emit.current(text);
    }, DELAY);
    return () => clearTimeout(timer);
  }, [text]);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key !== "/" || e.ctrlKey || e.metaKey || e.altKey || e.defaultPrevented) return;
      const target = e.target instanceof HTMLElement ? e.target : null;
      if (target && (target.isContentEditable || TYPING.has(target.tagName) || target.closest("[role=dialog]"))) {
        return;
      }
      const el = input.current;
      if (!el || el.offsetParent === null) return;
      e.preventDefault();
      el.focus();
      el.select();
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, []);

  const clear = () => {
    setText("");
    sent.current = "";
    emit.current("");
  };

  const active = value.trim() !== "";
  const open = focused || text !== "";
  // Число — лише до запиту, що вже на екрані, а не до недонабраного.
  const shown = active && count !== undefined && text.trim() === value.trim() ? count : null;

  return (
    <div
      className={cn(
        "relative shrink-0 transition-[width] duration-200 ease-out",
        open ? "w-56" : "w-40",
        className,
      )}
    >
      <SearchIcon
        className={cn(
          "pointer-events-none absolute top-1/2 left-2.5 size-3.5 -translate-y-1/2 transition-colors",
          active ? "text-primary" : "text-muted-foreground",
        )}
      />
      <input
        ref={input}
        type="text"
        role="searchbox"
        enterKeyHint="search"
        autoComplete="off"
        spellCheck={false}
        value={text}
        placeholder={placeholder}
        aria-label={label}
        onChange={(e) => setText(e.target.value)}
        onFocus={() => setFocused(true)}
        onBlur={() => setFocused(false)}
        onKeyDown={(e) => {
          if (e.key !== "Escape") return;
          e.preventDefault();
          if (text) clear();
          else e.currentTarget.blur();
        }}
        className={cn(
          "placeholder:text-muted-foreground selection:bg-primary selection:text-primary-foreground border-input bg-sunken flex h-8 w-full min-w-0 rounded-md border py-1 pl-8 text-sm shadow-xs transition-[color,box-shadow,border-color] outline-none",
          "focus-visible:border-ring focus-visible:ring-ring/50 focus-visible:ring-[3px]",
          active && "border-primary/50",
          shown !== null ? "pr-16" : "pr-8",
        )}
      />
      <span className="absolute inset-y-0 right-1.5 flex items-center gap-1">
        {shown !== null && (
          <span
            className={cn("text-xs tabular-nums", shown === 0 ? "text-destructive" : "text-muted-foreground")}
            title="знайдено"
          >
            {shown}
          </span>
        )}
        {text ? (
          <button
            type="button"
            aria-label="Очистити"
            title="очистити — Esc"
            className="text-muted-foreground hover:text-foreground rounded p-0.5"
            onMouseDown={(e) => e.preventDefault()}
            onClick={clear}
          >
            <XIcon className="size-3.5" />
          </button>
        ) : (
          !focused && (
            <kbd className="text-muted-foreground border-input pointer-events-none rounded border px-1.5 font-mono text-[10px] leading-4">
              /
            </kbd>
          )
        )}
      </span>
    </div>
  );
}

/**
 * Пошук нічого не знайшов. Якщо шукали у вікні — дія одна: шукати за весь час,
 * бо саме там лежить те, що людина пам'ятає, але давно бачила.
 */
export function SearchMiss({ q, onAllTime }: { q: string; onAllTime?: () => void }) {
  return (
    <Note className="flex flex-wrap items-center gap-x-2">
      Нічого за «{q}»
      {onAllTime && (
        <button type="button" className="text-primary hover:underline" onClick={onAllTime}>
          шукати за весь час
        </button>
      )}
    </Note>
  );
}
