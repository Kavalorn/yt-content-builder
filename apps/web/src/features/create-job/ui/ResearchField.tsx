"use client";

import { useState, type DragEvent } from "react";
import { EyeIcon, EyeOffIcon, FileTextIcon, FileUpIcon, LoaderIcon, XIcon } from "lucide-react";
import { cn } from "@/shared/lib";
import { Badge, Button, ErrorNote, Field } from "@/shared/ui";
import { useReadResearch } from "../api/research";
import { useDraft } from "../model/draft-store";

const ACCEPT = ".docx,.pdf,.md,.txt";

const chars = (n: number) => `${n.toLocaleString("uk-UA")} знаків`;

/**
 * Звіт дослідження — файлом: Word чи PDF із Gemini Deep Research.
 *
 * Сервер дістає з файлу текст і віддає його сюди; далі звіт живе в чернетці
 * текстом. З нього «10 назв» складають назви з кутом — кнопкою, коли людина
 * захоче, а не самі, — і на його фактах пишеться сценарій.
 */
export function ResearchField() {
  const draft = useDraft();
  const read = useReadResearch();
  const [over, setOver] = useState(false);
  const [shown, setShown] = useState(false);

  // Ручний текст робить звіт зайвим, як і опис: писати з нього нема кому.
  const manual = draft.scriptMode === "manual";
  const research = manual ? null : draft.research;
  const busy = read.isPending;

  const take = (file: File | undefined) => {
    if (!file || manual || busy) return;
    read.mutate(file, {
      onSuccess: (doc) => {
        draft.patch({ research: doc });
        setShown(false);
      },
    });
  };

  return (
    <Field
      as="div"
      label="Дослідження"
      className={cn(manual && "opacity-50")}
      info={
        <>
          <p>
            Звіт Gemini Deep Research чи інше дослідження — .docx, .pdf, .md або .txt. Сервер дістає з
            файлу текст; сам файл не зберігається.
          </p>
          <p>
            З нього кнопка «назви з дослідження» складає назви з кутом, а модель пише сценарій на його
            фактах — разом із референсами, якщо вони є.
          </p>
        </>
      }
      meta={manual ? "не потрібне" : research && chars(research.text.length)}
    >
      {research ? (
        <div className="grid gap-2">
          <div className="bg-sunken flex min-w-0 items-center gap-2 rounded-md border px-3 py-2">
            <FileTextIcon className="text-primary size-4 shrink-0" />
            <span className="grid min-w-0 flex-1">
              <span className="truncate text-sm" title={research.title ?? research.name}>
                {research.title ?? research.name}
              </span>
              {research.title && (
                <span className="text-muted-foreground truncate text-xs" title={research.name}>
                  {research.name}
                </span>
              )}
            </span>
            {research.clipped && (
              <Badge variant="warning" title="текст довший за межу — кінець обрізано">
                обрізано
              </Badge>
            )}
            <Button
              variant="ghost"
              size="icon-sm"
              title={shown ? "сховати текст" : "текст, який дістав сервер"}
              onClick={() => setShown((was) => !was)}
            >
              {shown ? <EyeOffIcon className="size-3.5" /> : <EyeIcon className="size-3.5" />}
            </Button>
            <Button
              variant="ghost"
              size="icon-sm"
              title="прибрати"
              onClick={() => {
                draft.patch({ research: null });
                setShown(false);
              }}
            >
              <XIcon className="size-3.5" />
            </Button>
          </div>
          {shown && (
            <pre className="bg-sunken max-h-80 overflow-auto rounded-md border p-3 text-xs whitespace-pre-wrap">
              {research.text}
            </pre>
          )}
        </div>
      ) : (
        <label
          onDragOver={(e: DragEvent<HTMLLabelElement>) => {
            e.preventDefault();
            if (!busy && !manual) setOver(true);
          }}
          onDragLeave={() => setOver(false)}
          onDrop={(e: DragEvent<HTMLLabelElement>) => {
            e.preventDefault();
            setOver(false);
            take(e.dataTransfer.files[0]);
          }}
          className={cn(
            "bg-sunken hover:border-primary/50 text-muted-foreground flex cursor-pointer items-center gap-2 rounded-md border border-dashed px-3 py-2.5 text-sm transition-colors",
            over && "border-primary bg-primary/5",
            (busy || manual) && "pointer-events-none",
          )}
        >
          <input
            type="file"
            className="sr-only"
            accept={ACCEPT}
            disabled={busy || manual}
            onChange={(e) => {
              take(e.target.files?.[0]);
              e.target.value = "";
            }}
          />
          {busy ? (
            <LoaderIcon className="text-primary size-4 animate-spin" />
          ) : (
            <FileUpIcon className="text-primary size-4" />
          )}
          {busy ? "читаю файл…" : "Файл .docx чи .pdf — перетягніть або оберіть"}
        </label>
      )}
      <ErrorNote error={read.error} />
    </Field>
  );
}
