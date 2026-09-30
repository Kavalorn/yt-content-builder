import React from "react";
import { interpolate, useCurrentFrame } from "remotion";
import { Icon } from "./Icons";
import { C, EASE, F, glow } from "./theme";

export type ChatMessage = {
  role: "user" | "assistant";
  /** User bubbles show their text. Assistant replies may leave it out and
   * show `lines` of ruled placeholder instead — the answer is not the point. */
  text?: string;
  lines?: number;
  at?: number;
};

/**
 * A chatbot as the product surface people actually use: history sidebar,
 * the conversation, the prompt box — and the one thing the app writes on
 * its own, the chat title.
 *
 * `AppWindow` is an empty frame and `Terminal` is a prompt with no chrome;
 * neither has the sidebar, and the sidebar is where the claim lives in a
 * privacy film: the app summarises your intent into a title (`newTitle`,
 * typed in at `titleAt` and lit), and that title is what leaves the page.
 * `url` adds a browser address bar for the "it is a web page" beat; `share`
 * lights the share control and shows the public link state.
 */
export const ChatUI: React.FC<{
  /** App name at the top of the sidebar. */
  brand?: string;
  /** Older chats in the sidebar, drawn dim. */
  titles?: string[];
  newTitle?: string;
  titleAt?: number;
  /** Characters per second for the title and the draft. */
  cps?: number;
  messages?: ChatMessage[];
  /** Text being typed into the prompt box. Cleared at `sendAt`. */
  draft?: string;
  draftAt?: number;
  sendAt?: number;
  url?: string;
  urlAt?: number;
  /** Frame the share control lights and the window's lock opens. */
  shareAt?: number;
  width?: number;
  height?: number;
  sidebar?: number;
  accent?: string;
  delay?: number;
  style?: React.CSSProperties;
}> = ({
  brand = "Chat",
  titles = [],
  newTitle,
  titleAt = 0,
  cps = 26,
  messages = [],
  draft,
  draftAt = 0,
  sendAt,
  url,
  urlAt = 0,
  shareAt,
  width = 1500,
  height = 780,
  sidebar = 440,
  accent = C.neon,
  delay = 0,
  style,
}) => {
  const frame = useCurrentFrame();
  const clamp = { extrapolateLeft: "clamp", extrapolateRight: "clamp" } as const;
  const enter = interpolate(frame, [delay, delay + 16], [0, 1], { ...clamp, easing: EASE });
  const typed = (text: string, at: number) =>
    text.slice(0, Math.max(0, Math.floor(((frame - at) / 30) * cps)));

  const titleText = newTitle ? typed(newTitle, titleAt) : "";
  const titleOn = newTitle !== undefined && frame >= titleAt;
  const titleDone = newTitle !== undefined && titleText.length >= newTitle.length;
  const titleGlow = interpolate(frame, [titleAt, titleAt + 10], [0, 1], clamp);
  const caret = Math.floor(frame / 15) % 2 === 0;

  const sent = sendAt !== undefined && frame >= sendAt;
  const draftText = draft && !sent ? typed(draft, draftAt) : "";
  const shared = shareAt !== undefined && frame >= shareAt;
  const shareGlow = shareAt === undefined ? 0 : interpolate(frame, [shareAt, shareAt + 12], [0, 1], clamp);
  const urlIn = interpolate(frame, [urlAt, urlAt + 14], [0, 1], { ...clamp, easing: EASE });
  const barH = url ? 64 : 0;

  return (
    <div
      style={{
        position: "relative",
        width,
        height,
        borderRadius: 26,
        overflow: "hidden",
        background: C.bgDeep,
        border: `2px solid ${C.panel}`,
        boxShadow: "0 30px 90px rgba(0,0,0,0.55)",
        opacity: enter,
        translate: `0px ${(1 - enter) * 24}px`,
        ...style,
      }}
    >
      {url ? (
        <div
          style={{
            height: barH,
            display: "flex",
            alignItems: "center",
            gap: 18,
            padding: "0 26px",
            background: C.panel,
            borderBottom: `1px solid ${C.bg}`,
            opacity: 0.35 + urlIn * 0.65,
          }}
        >
          <div style={{ display: "flex", gap: 10 }}>
            {["#FF5F57", "#FEBC2E", "#28C840"].map((c) => (
              <div key={c} style={{ width: 14, height: 14, borderRadius: 7, background: c, opacity: 0.8 }} />
            ))}
          </div>
          <div
            style={{
              flex: 1,
              height: 40,
              borderRadius: 20,
              background: C.bg,
              display: "flex",
              alignItems: "center",
              gap: 12,
              padding: "0 20px",
              fontFamily: F.mono,
              fontSize: 22,
              color: C.white,
              border: `1px solid ${urlIn > 0.5 ? accent + "88" : "transparent"}`,
            }}
          >
            <Icon name={shared ? "globe" : "lock"} size={22} color={shared ? accent : C.gray} />
            {url}
          </div>
        </div>
      ) : null}

      <div style={{ display: "flex", height: height - barH }}>
        {/* sidebar — `sidebar={0}` drops it, for a shared page seen by a visitor */}
        {sidebar > 0 ? (
        <div
          style={{
            width: sidebar,
            background: "rgba(42,50,58,0.55)",
            borderRight: `1px solid ${C.panel}`,
            padding: "30px 24px",
            boxSizing: "border-box",
            display: "flex",
            flexDirection: "column",
            gap: 12,
          }}
        >
          <div style={{ fontFamily: F.bold, fontSize: 34, color: C.white, marginBottom: 14 }}>{brand}</div>
          <div
            style={{
              fontFamily: F.mono,
              fontSize: 17,
              letterSpacing: 3,
              color: C.gray,
              textTransform: "uppercase",
              marginBottom: 4,
            }}
          >
            Chats
          </div>
          {titleOn ? (
            <div
              style={{
                padding: "16px 18px",
                borderRadius: 14,
                background: `${accent}${titleDone ? "22" : "12"}`,
                border: `2px solid ${accent}`,
                boxShadow: glow(accent, titleGlow * 0.8),
                fontFamily: F.bold,
                fontSize: 27,
                lineHeight: 1.25,
                color: C.white,
                minHeight: 34,
              }}
            >
              {titleText}
              {!titleDone && caret ? <span style={{ color: accent }}>▍</span> : null}
            </div>
          ) : null}
          {titles.map((t) => (
            <div
              key={t}
              style={{
                padding: "12px 18px",
                fontFamily: F.regular,
                fontSize: 23,
                color: C.gray,
                opacity: 0.55,
                whiteSpace: "nowrap",
                overflow: "hidden",
                textOverflow: "ellipsis",
              }}
            >
              {t}
            </div>
          ))}
        </div>
        ) : null}

        {/* conversation */}
        <div
          style={{
            flex: 1,
            position: "relative",
            padding: "36px 44px",
            boxSizing: "border-box",
            display: "flex",
            flexDirection: "column",
            gap: 24,
          }}
        >
          {shareAt !== undefined ? (
            <div
              style={{
                position: "absolute",
                top: 24,
                right: 30,
                display: "flex",
                alignItems: "center",
                gap: 10,
                padding: "10px 20px",
                borderRadius: 999,
                border: `2px solid ${shared ? accent : C.panel}`,
                background: shared ? `${accent}22` : "transparent",
                boxShadow: glow(accent, shareGlow * 0.8),
                fontFamily: F.bold,
                fontSize: 22,
                color: shared ? accent : C.gray,
              }}
            >
              <Icon name="link" size={22} color={shared ? accent : C.gray} strokeWidth={2} />
              Share
            </div>
          ) : null}

          {messages.map((m, i) => {
            const at = m.at ?? delay;
            const e = interpolate(frame, [at, at + 12], [0, 1], { ...clamp, easing: EASE });
            const mine = m.role === "user";
            return (
              <div
                key={i}
                style={{
                  alignSelf: mine ? "flex-end" : "flex-start",
                  maxWidth: mine ? "78%" : "92%",
                  width: mine ? undefined : "92%",
                  opacity: e,
                  translate: `0px ${(1 - e) * 14}px`,
                  marginTop: i === 0 && shareAt !== undefined ? 50 : 0,
                }}
              >
                {mine ? (
                  <div
                    style={{
                      padding: "20px 28px",
                      borderRadius: 24,
                      borderBottomRightRadius: 6,
                      background: C.panel,
                      fontFamily: F.regular,
                      fontSize: 30,
                      lineHeight: 1.35,
                      color: C.white,
                    }}
                  >
                    {m.text}
                  </div>
                ) : (
                  <div style={{ display: "flex", gap: 18 }}>
                    <div
                      style={{
                        width: 44,
                        height: 44,
                        flexShrink: 0,
                        borderRadius: 22,
                        border: `2px solid ${accent}88`,
                        display: "flex",
                        alignItems: "center",
                        justifyContent: "center",
                      }}
                    >
                      <Icon name="sparkle" size={24} color={accent} />
                    </div>
                    <div style={{ flex: 1, display: "flex", flexDirection: "column", gap: 14, paddingTop: 8 }}>
                      {m.text ? (
                        <div style={{ fontFamily: F.regular, fontSize: 28, lineHeight: 1.4, color: C.white }}>
                          {m.text}
                        </div>
                      ) : null}
                      {Array.from({ length: m.lines ?? 0 }).map((_, l) => (
                        <div
                          key={l}
                          style={{
                            height: 14,
                            borderRadius: 7,
                            width: `${[96, 88, 92, 70, 84, 60][l % 6]}%`,
                            background: C.panel,
                            opacity: interpolate(frame, [at + 4 + l * 3, at + 12 + l * 3], [0, 1], clamp),
                          }}
                        />
                      ))}
                    </div>
                  </div>
                )}
              </div>
            );
          })}

          {/* prompt box */}
          <div
            style={{
              position: "absolute",
              left: 44,
              right: 44,
              bottom: 32,
              minHeight: 80,
              borderRadius: 22,
              border: `2px solid ${draftText ? accent + "aa" : C.panel}`,
              background: C.bg,
              display: "flex",
              alignItems: "center",
              padding: "14px 26px",
              boxSizing: "border-box",
              fontFamily: F.regular,
              fontSize: 28,
              color: draftText ? C.white : C.gray,
            }}
          >
            <div style={{ flex: 1 }}>
              {draftText || "Ask anything"}
              {draftText && draftText.length < (draft ?? "").length && caret ? (
                <span style={{ color: accent }}>▍</span>
              ) : null}
            </div>
            <div
              style={{
                width: 48,
                height: 48,
                borderRadius: 24,
                background: draftText ? accent : C.panel,
                display: "flex",
                alignItems: "center",
                justifyContent: "center",
              }}
            >
              <svg width={24} height={24} viewBox="0 0 24 24" fill="none" stroke={C.bgDeep} strokeWidth={2.6}>
                <path d="M12 19V5M5.5 11.5 12 5l6.5 6.5" />
              </svg>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
