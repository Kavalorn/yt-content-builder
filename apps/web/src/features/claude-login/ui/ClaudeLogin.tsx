"use client";

import { useEffect, useRef, useState } from "react";
import { useQueryClient } from "@tanstack/react-query";
import { ExternalLinkIcon, LoaderIcon, LogInIcon } from "lucide-react";
import { qk } from "@/shared/api";
import { Button, ErrorNote, InfoTip, Input } from "@/shared/ui";
import { isLoginLive, useCancelLogin, useClaudeLogin, useSendLoginCode, useStartLogin } from "../api/login";

/**
 * Новий вхід Claude Code в акаунт, коли OAuth протермінувався.
 *
 * Сервер запускає `claude auth login` і віддає посилання. На машині з сервером
 * CLI сам відкриває браузер, і вхід закінчується колбеком — тут лишається
 * лише дочекатись. З телефона колбек на `localhost` не дійде, тож сторінка
 * входу показує код, і його вставляють у поле.
 *
 * `onDone` — те, заради чого входили: кличеться, лише коли вхід закінчився
 * на очах у цієї панелі, а не тоді, коли її відкрили вже після нього.
 */
export function ClaudeLogin({ label = "увійти в Claude", onDone }: { label?: string; onDone?: () => void }) {
  const client = useQueryClient();
  const { data } = useClaudeLogin();
  const start = useStartLogin();
  const send = useSendLoginCode();
  const cancel = useCancelLogin();
  const [code, setCode] = useState("");

  const phase = data?.phase;
  const before = useRef(phase);
  useEffect(() => {
    const was = before.current;
    before.current = phase;
    if (phase !== "done" || !isLoginLive(was)) return;
    setCode("");
    // Разом із входом сервер звіряє тариф і моделі — панель моделей має це побачити.
    void client.invalidateQueries({ queryKey: qk.claudeCatalog });
    onDone?.();
  }, [phase, client, onDone]);

  if (!data) return null;

  if (data.phase === "waiting" && data.url) {
    const typed = code.trim();
    return (
      <div className="grid gap-1.5">
        <span className="flex items-center gap-1">
          <a
            className="text-primary inline-flex items-center gap-1 text-sm hover:underline"
            href={data.url}
            target="_blank"
            rel="noreferrer"
          >
            сторінка входу Claude <ExternalLinkIcon className="size-3" />
          </a>
          <InfoTip>
            На комп&apos;ютері з сервером браузер відкрився сам: досить увійти там, і вхід закінчиться без
            коду. З іншого пристрою відкрийте сторінку входу, увійдіть і вставте сюди код, який вона
            покаже, — цілим, разом із частиною після #.
          </InfoTip>
        </span>
        <form
          className="flex flex-wrap items-center gap-2"
          onSubmit={(event) => {
            event.preventDefault();
            if (typed) send.mutate(typed);
          }}
        >
          <Input
            className="h-8 w-72 max-w-full font-mono text-xs"
            value={code}
            placeholder="код зі сторінки входу"
            autoComplete="off"
            spellCheck={false}
            onChange={(event) => setCode(event.target.value)}
          />
          <Button type="submit" size="sm" disabled={!typed || send.isPending}>
            {send.isPending ? <LoaderIcon className="animate-spin" /> : <LogInIcon />}
            {send.isPending ? "перевіряю код…" : "увійти"}
          </Button>
          <Button type="button" variant="ghost" size="sm" disabled={cancel.isPending} onClick={() => cancel.mutate()}>
            скасувати
          </Button>
        </form>
        <ErrorNote error={send.error ?? cancel.error} />
      </div>
    );
  }

  const busy = isLoginLive(data.phase) || start.isPending;

  return (
    <div className="grid gap-1.5">
      <span className="flex flex-wrap items-center gap-x-3 gap-y-1">
        <Button size="sm" variant="outline" disabled={busy} onClick={() => start.mutate()}>
          {busy ? <LoaderIcon className="animate-spin" /> : <LogInIcon />}
          {data.phase === "checking" ? "перевіряю код…" : busy ? "відкриваю вхід…" : label}
        </Button>
        {data.phase === "done" && <span className="text-primary text-xs">вхід поновлено</span>}
        {data.phase === "failed" && data.note && (
          <span className="text-warning text-xs">не вдалось: {data.note}</span>
        )}
      </span>
      <ErrorNote error={start.error} />
    </div>
  );
}
