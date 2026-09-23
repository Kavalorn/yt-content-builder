"use client";

import { useState } from "react";
import type { ModelInfo, ProviderId, ProviderState } from "@/shared/api";
import { Button, ErrorNote, Input, Label, Note } from "@/shared/ui";
import { useSaveProviderKey } from "@/entities/settings";
import { ClaudeStatus } from "./ClaudeStatus";

/**
 * Ключі провайдерів.
 *
 * Раніше ключ клали руками у `.secrets/providers.json`, і про те, що він не
 * той, дізнавались через годину — на кроці, який упав. Тут він перевіряється
 * одразу: сервер питає провайдера й повертає його відповідь — тариф, залишок
 * кредитів і скільки безкоштовних запитів лишилось на сьогодні.
 *
 * Сам ключ їде тільки в один бік. Назад приходить маска: за хвостом видно, той
 * самий він чи вже інший, а для підбору цього замало.
 */
export function ProviderKeys({
  providers,
  models,
}: {
  providers: ProviderState[];
  models: ModelInfo[];
}) {
  const save = useSaveProviderKey();
  const [editing, setEditing] = useState<ProviderId | null>(null);
  const [value, setValue] = useState("");
  const [said, setSaid] = useState<string | null>(null);

  const apply = (provider: ProviderId) => {
    save.mutate(
      { provider, key: value },
      {
        onSuccess: (next) => {
          setSaid(next.note);
          setEditing(null);
          setValue("");
        },
      },
    );
  };

  return (
    <div className="grid gap-1.5">
      <Label asChild>
        <span>Провайдери моделей</span>
      </Label>

      {providers.map((provider) => {
        // Недоступні моделі — у списку заради того, щоб про них знали, але не в лічбі.
        const mine = models.filter((m) => m.provider === provider.id && !m.unavailable);
        const free = mine.filter((m) => m.free).length;
        const open = editing === provider.id;

        return (
          <div key={provider.id} className="bg-sunken grid gap-2 rounded-md border p-2.5">
            <div className="flex flex-wrap items-baseline gap-x-3 gap-y-1 text-sm">
              <span className={provider.ready ? "text-primary" : "text-warning"}>
                {provider.ready ? "готовий" : "немає ключа"}
              </span>
              <span className="min-w-0 flex-1 truncate">{provider.title}</span>
              <span className="text-muted-foreground font-mono text-xs tabular-nums">
                {mine.length} моделей{free > 0 ? `, ${free} безкоштовних` : ""}
              </span>
            </div>

            {!provider.needsKey && (
              <span className="text-muted-foreground text-xs">
                Ходить по підписці через свій CLI — ключ не потрібен і не заводиться. Список
                моделей сервер звіряє з самим Claude Code.
              </span>
            )}

            {provider.id === "anthropic" && <ClaudeStatus models={mine} />}

            {provider.needsKey && provider.fromEnv && (
              <span className="text-muted-foreground text-xs">
                Ключ зі змінної оточення ({provider.key}). Панель його не чіпає: що покладено в
                оточення, там же й правиться.
              </span>
            )}

            {provider.needsKey && !provider.fromEnv && (
              <div className="flex flex-wrap items-center gap-2">
                {open ? (
                  <>
                    <Input
                      autoFocus
                      type="password"
                      value={value}
                      disabled={save.isPending}
                      placeholder="вставте ключ"
                      className="h-8 max-w-96 font-mono text-xs"
                      onChange={(e) => setValue(e.target.value)}
                      onKeyDown={(e) => e.key === "Enter" && value.trim() && apply(provider.id)}
                    />
                    <Button
                      size="sm"
                      disabled={save.isPending || !value.trim()}
                      onClick={() => apply(provider.id)}
                    >
                      {save.isPending ? "перевіряю…" : "зберегти"}
                    </Button>
                    <Button
                      variant="ghost"
                      size="sm"
                      disabled={save.isPending}
                      onClick={() => {
                        setEditing(null);
                        setValue("");
                      }}
                    >
                      скасувати
                    </Button>
                  </>
                ) : (
                  <>
                    {provider.key && (
                      <span className="text-muted-foreground font-mono text-xs">{provider.key}</span>
                    )}
                    <Button
                      variant="ghost"
                      size="sm"
                      disabled={save.isPending}
                      onClick={() => {
                        setSaid(null);
                        setEditing(provider.id);
                      }}
                    >
                      {provider.key ? "замінити" : "додати ключ"}
                    </Button>
                    {provider.key && (
                      <Button
                        variant="ghost"
                        size="sm"
                        disabled={save.isPending}
                        onClick={() => {
                          setSaid(null);
                          save.mutate({ provider: provider.id, remove: true });
                        }}
                      >
                        прибрати
                      </Button>
                    )}
                  </>
                )}
              </div>
            )}
          </div>
        );
      })}

      {said && <Note className="text-xs">{said}</Note>}
      <ErrorNote error={save.error} />

      <Note className="text-xs">
        Ключ перевіряється в провайдера перед записом і лягає в
        `.secrets/providers.json` — теку, якої немає в git. Назад він не віддається: у відповіді
        тільки початок і хвіст.
      </Note>
    </div>
  );
}
