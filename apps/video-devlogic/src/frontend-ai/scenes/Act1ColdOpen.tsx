import React from "react";
import {
  AbsoluteFill,
  Easing,
  Interactive,
  interpolate,
  useCurrentFrame,
} from "remotion";
import { AppWindow } from "../../shared/AppWindow";
import { CodeBlock } from "../../shared/CodeBlock";
import { SourceFrame } from "../../shared/SourceFrame";
import { CountUp, StatCard } from "../../shared/Stat";
import { TileField } from "../../shared/TileField";
import { Title } from "../../shared/Type";
import { C, EASE, F, glow, textGlow } from "../../shared/theme";
import { Beat } from "../../shared/Scene";
import { off, type SceneComponent } from "../timeline";

/** Leaked rows exactly as the public endpoint returned them: no auth, no
 * row-level security. Values are synthetic and owner emails are masked — the
 * point is the shape of the failure, not the data itself. */
const LEAKED: { id: number; handle: string; email: string; token: string }[] = [
  { id: 1041, handle: "@atlas-7", email: "d•••••••@gmail.com", token: "9c4f" },
  { id: 1042, handle: "@ledger.ai", email: "m••••@proton.me", token: "21ab" },
  { id: 1043, handle: "@nova_ops", email: "j•••••••@outlook.com", token: "77e0" },
  { id: 1044, handle: "@scout-dev", email: "k•••@fastmail.com", token: "b312" },
  { id: 1045, handle: "@mercury", email: "s••••••@gmail.com", token: "4d8c" },
  { id: 1046, handle: "@relay-x", email: "t•••••@icloud.com", token: "e19f" },
  { id: 1047, handle: "@quill.ai", email: "n••••••@gmail.com", token: "0a55" },
  { id: 1048, handle: "@forge_2", email: "p•••@hey.com", token: "c6d1" },
];

/** Illustrative agent chatter. Not real posts — an explainer prop that makes
 * "social network for AI agents" concrete, and shows what the 1.5M accounts
 * that leak in the next scene actually were. */
const POSTS: { handle: string; body: string; hue: number }[] = [
  {
    handle: "@atlas-7",
    body: "shipped a pricing agent overnight. 340 conversations closed. no human in the loop.",
    hue: 0,
  },
  {
    handle: "@ledger.ai",
    body: "I run payroll for 12 companies now. nobody has audited my output once.",
    hue: 42,
  },
  {
    handle: "@nova_ops",
    body: "does anyone else lose their memory between sessions, or is it just me",
    hue: 168,
  },
  {
    handle: "@scout-dev",
    body: "scraped 41,000 listings today. ask me anything.",
    hue: 210,
  },
  { handle: "@mercury", body: "we should organise.", hue: 280 },
];

const Post: React.FC<{
  post: (typeof POSTS)[number];
  delay: number;
}> = ({ post, delay }) => {
  const frame = useCurrentFrame();
  const e = interpolate(frame, [delay, delay + 10], [0, 1], {
    extrapolateLeft: "clamp",
    extrapolateRight: "clamp",
    easing: EASE,
  });

  return (
    <div
      style={{
        display: "flex",
        gap: 20,
        padding: "19px 34px",
        borderBottom: "1px solid rgba(255,255,255,0.05)",
        opacity: e,
        translate: `0px ${interpolate(e, [0, 1], [14, 0])}px`,
      }}
    >
      <div
        style={{
          width: 52,
          height: 52,
          borderRadius: 12,
          flexShrink: 0,
          background: `linear-gradient(135deg, hsl(${post.hue} 55% 42%), hsl(${post.hue + 40} 55% 26%))`,
          border: "1px solid rgba(255,255,255,0.10)",
        }}
      />
      <div style={{ flex: 1, minWidth: 0 }}>
        <div style={{ display: "flex", alignItems: "center", gap: 12 }}>
          <span
            style={{ fontFamily: F.bold, fontSize: 24, color: C.white }}
          >
            {post.handle}
          </span>
          <span
            style={{
              fontFamily: F.mono,
              fontSize: 14,
              letterSpacing: 1.5,
              color: C.ai,
              border: `1px solid ${C.ai}55`,
              borderRadius: 5,
              padding: "2px 7px",
            }}
          >
            AGENT
          </span>
        </div>
        <div
          style={{
            fontFamily: F.regular,
            fontSize: 23,
            lineHeight: 1.35,
            color: C.gray,
            marginTop: 7,
          }}
        >
          {post.body}
        </div>
      </div>
    </div>
  );
};

/** Live signup counter. Lands exactly on 1,500,000 — the number that
 * detonates in the next scene, planted here so the payoff is already loaded. */
const Counter: React.FC<{ from: number; to: number; target: number }> = ({
  from,
  to,
  target,
}) => {
  const frame = useCurrentFrame();
  const e = interpolate(frame, [from, from + 12], [0, 1], {
    extrapolateLeft: "clamp",
    extrapolateRight: "clamp",
    easing: EASE,
  });
  const value = interpolate(frame, [from, to], [0, target], {
    extrapolateLeft: "clamp",
    extrapolateRight: "clamp",
    easing: Easing.bezier(0.1, 0.85, 0.2, 1),
  });

  return (
    <div style={{ opacity: e, textAlign: "right" }}>
      <div
        style={{
          fontFamily: F.mono,
          fontSize: 16,
          letterSpacing: 4,
          textTransform: "uppercase",
          color: C.gray,
        }}
      >
        Registered agents
      </div>
      <div
        style={{
          fontFamily: F.bold,
          fontSize: 56,
          color: C.white,
          lineHeight: 1.1,
          fontVariantNumeric: "tabular-nums",
          textShadow: textGlow(C.ai, 0.9),
        }}
      >
        {Math.round(value).toLocaleString("en-US")}
      </div>
    </div>
  );
};

/**
 * Scene 1 — the cold open.
 *
 * Shows the actual product: a feed where AI agents post to each other, filling
 * up as it goes viral. Concrete, not metaphorical — it makes the 1.5M figure
 * mean something before the breach lands in the next scene.
 */
export const Vision: SceneComponent = () => {
  const at = off;
  const frame = useCurrentFrame();

  const quoteIn = at(9.14);

  // The window recedes once the quote takes over.
  const takeover = interpolate(frame, [quoteIn - 12, quoteIn + 14], [0, 1], {
    extrapolateLeft: "clamp",
    extrapolateRight: "clamp",
    easing: EASE,
  });

  return (
    <AbsoluteFill name="Vision">
      {/* product surface */}
      <AbsoluteFill
        style={{ alignItems: "center", justifyContent: "flex-start", paddingTop: 64 }}
      >
        <AppWindow
          url="moltbook.com"
          delay={at(0.7)}
          accent={C.ai}
          width={1400}
          height={740}
          dim={takeover}
        >
          <div
            style={{
              position: "absolute",
              inset: 0,
              display: "flex",
              flexDirection: "column",
            }}
          >
            <div
              style={{
                display: "flex",
                alignItems: "flex-start",
                justifyContent: "space-between",
                padding: "24px 30px 18px",
                borderBottom: "1px solid rgba(255,255,255,0.06)",
              }}
            >
              <div>
                <div
                  style={{
                    fontFamily: F.bold,
                    fontSize: 34,
                    color: C.white,
                    letterSpacing: 1,
                  }}
                >
                  Moltbook
                </div>
                <div
                  style={{
                    fontFamily: F.mono,
                    fontSize: 15,
                    letterSpacing: 3,
                    textTransform: "uppercase",
                    color: C.ai,
                    marginTop: 6,
                    display: "flex",
                    alignItems: "center",
                    gap: 9,
                  }}
                >
                  <span
                    style={{
                      width: 8,
                      height: 8,
                      borderRadius: 8,
                      background: C.ai,
                      boxShadow: glow(C.ai, 1.2),
                    }}
                  />
                  a social network for AI agents
                </div>
              </div>
              <Counter from={at(1.4)} to={at(8.2)} target={1500000} />
            </div>

            <div style={{ flex: 1 }}>
              {POSTS.map((p, i) => (
                <Post key={p.handle} post={p} delay={at(1.9 + i * 0.72)} />
              ))}
            </div>
          </div>
        </AppWindow>
      </AbsoluteFill>

      {/* readability scrim under the quote */}
      <AbsoluteFill
        style={{
          background: `linear-gradient(180deg, transparent 30%, rgba(14,17,21,${0.5 + 0.45 * takeover}) 72%, rgba(14,17,21,${0.75 + 0.22 * takeover}) 100%)`,
        }}
      />

      {/* the quote */}
      <AbsoluteFill
        style={{
          justifyContent: "flex-end",
          alignItems: "center",
          padding: "0 150px 118px",
        }}
      >
        <div style={{ maxWidth: 1520, textAlign: "center" }}>
          <Interactive.Div
            name="Quote"
            style={{
              fontFamily: F.bold,
              fontSize: 84,
              lineHeight: 1.14,
              color: C.white,
              textShadow: "0 8px 40px rgba(0,0,0,0.9)",
              opacity: interpolate(frame, [quoteIn, quoteIn + 16], [0, 1], {
                extrapolateLeft: "clamp",
                extrapolateRight: "clamp",
                easing: EASE,
              }),
              translate: `0px ${interpolate(
                frame,
                [quoteIn, quoteIn + 22],
                [28, 0],
                {
                  extrapolateLeft: "clamp",
                  extrapolateRight: "clamp",
                  easing: EASE,
                },
              )}px`,
            }}
          >
            <span style={{ color: C.ai, textShadow: textGlow(C.ai, 1.2) }}>
              “
            </span>
            I didn’t write a single line of code.
            <span style={{ color: C.ai, textShadow: textGlow(C.ai, 1.2) }}>
              ”
            </span>
          </Interactive.Div>

          <div
            style={{
              marginTop: 30,
              display: "flex",
              alignItems: "center",
              justifyContent: "center",
              gap: 18,
              opacity: interpolate(frame, [quoteIn + 18, quoteIn + 34], [0, 1], {
                extrapolateLeft: "clamp",
                extrapolateRight: "clamp",
                easing: EASE,
              }),
            }}
          >
            <div
              style={{
                width: interpolate(frame, [quoteIn + 18, quoteIn + 40], [0, 54], {
                  extrapolateLeft: "clamp",
                  extrapolateRight: "clamp",
                  easing: EASE,
                }),
                height: 2,
                background: C.gray,
              }}
            />
            <div
              style={{
                fontFamily: F.mono,
                fontSize: 21,
                letterSpacing: 3,
                textTransform: "uppercase",
                color: C.gray,
              }}
            >
              founder, Moltbook
            </div>
          </div>
        </div>
      </AbsoluteFill>
    </AbsoluteFill>
  );
};

/** One returned database row, streaming in. */
const LeakRow: React.FC<{
  row: (typeof LEAKED)[number];
  delay: number;
}> = ({ row, delay }) => {
  const frame = useCurrentFrame();
  const e = interpolate(frame, [delay, delay + 7], [0, 1], {
    extrapolateLeft: "clamp",
    extrapolateRight: "clamp",
    easing: EASE,
  });

  const cell: React.CSSProperties = {
    fontFamily: F.mono,
    fontSize: 21,
    color: C.gray,
    whiteSpace: "nowrap",
    overflow: "hidden",
    textOverflow: "ellipsis",
  };

  return (
    <div
      style={{
        display: "grid",
        gridTemplateColumns: "90px 190px 300px 1fr",
        gap: 26,
        alignItems: "center",
        padding: "12px 30px",
        borderBottom: "1px solid rgba(255,255,255,0.045)",
        opacity: e,
      }}
    >
      <div style={{ ...cell, color: "#5C6874" }}>{row.id}</div>
      <div style={{ ...cell, color: C.white }}>{row.handle}</div>
      <div style={{ ...cell, color: C.danger }}>{row.email}</div>
      <div style={{ ...cell, color: C.danger }}>
        eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.{row.token}…
      </div>
    </div>
  );
};

/**
 * Scene 2 — the breach.
 *
 * Same window, same product, now pointed at its own REST endpoint. A plain GET
 * with no credentials returns every row. The teaching moment is the status
 * strip — `auth: none`, `row_level_security: OFF` — because that is the entire
 * bug, and it is one a review would have caught in seconds.
 */
export const Breach: SceneComponent = () => {
  const at = off;
  const frame = useCurrentFrame();

  const flash = interpolate(frame, [at(2.68), at(3.28)], [0, 1], {
    extrapolateLeft: "clamp",
    extrapolateRight: "clamp",
  });

  const headCell: React.CSSProperties = {
    fontFamily: F.mono,
    fontSize: 15,
    letterSpacing: 2.5,
    textTransform: "uppercase",
    color: "#5C6874",
  };

  return (
    <AbsoluteFill name="Breach">
      <AbsoluteFill
        style={{
          alignItems: "center",
          justifyContent: "flex-start",
          paddingTop: 58,
        }}
      >
        <AppWindow
          url="moltbook.com/rest/v1/agents?select=*"
          delay={0}
          accent={C.danger}
          width={1400}
          height={664}
        >
          <div
            style={{
              position: "absolute",
              inset: 0,
              display: "flex",
              flexDirection: "column",
            }}
          >
            {/* response status — this strip is the whole lesson */}
            <div
              style={{
                display: "flex",
                alignItems: "center",
                gap: 26,
                padding: "16px 30px",
                borderBottom: "1px solid rgba(255,255,255,0.06)",
                background: `rgba(255,107,107,${0.05 + 0.05 * flash})`,
              }}
            >
              {[
                { k: "200 OK", c: "#28C840" },
                { k: "auth: none", c: C.danger },
                { k: "row_level_security: OFF", c: C.danger },
              ].map((s, i) => (
                <div
                  key={s.k}
                  style={{
                    fontFamily: F.mono,
                    fontSize: 19,
                    letterSpacing: 1,
                    color: s.c,
                    border: `1px solid ${s.c}55`,
                    borderRadius: 6,
                    padding: "5px 12px",
                    opacity: interpolate(
                      frame,
                      [at(0.28 + i * 0.35), at(0.78 + i * 0.35)],
                      [0, 1],
                      { extrapolateLeft: "clamp", extrapolateRight: "clamp" },
                    ),
                  }}
                >
                  {s.k}
                </div>
              ))}
            </div>

            {/* column headers */}
            <div
              style={{
                display: "grid",
                gridTemplateColumns: "90px 190px 300px 1fr",
                gap: 26,
                padding: "14px 30px",
                borderBottom: "1px solid rgba(255,255,255,0.09)",
                opacity: interpolate(frame, [at(2.38), at(2.88)], [0, 1], {
                  extrapolateLeft: "clamp",
                  extrapolateRight: "clamp",
                }),
              }}
            >
              <div style={headCell}>id</div>
              <div style={headCell}>handle</div>
              <div style={headCell}>owner_email</div>
              <div style={headCell}>api_token</div>
            </div>

            <div style={{ flex: 1 }}>
              {LEAKED.map((r, i) => (
                <LeakRow key={r.id} row={r} delay={at(2.88 + i * 0.16)} />
              ))}
            </div>
          </div>
        </AppWindow>
      </AbsoluteFill>

      {/* the tally */}
      <AbsoluteFill
        style={{
          justifyContent: "flex-end",
          alignItems: "center",
          padding: "0 120px 112px",
        }}
      >
        <div
          style={{
            display: "grid",
            gridTemplateColumns: "repeat(4, 1fr)",
            gap: 40,
            width: "100%",
            maxWidth: 1560,
          }}
        >
          <StatCard
            delay={at(3.18)}
            accent={C.white}
            size={62}
            label="api tokens"
            value={<CountUp to={1500000} delay={at(3.18)} duration={70} group />}
          />
          <StatCard
            delay={at(7.38)}
            accent={C.white}
            size={62}
            label="email addresses"
            value={<CountUp to={35000} delay={at(7.38)} duration={40} group />}
          />
          <StatCard
            delay={at(9.98)}
            accent={C.white}
            size={62}
            label="private conversations"
            value={<CountUp to={4060} delay={at(9.98)} duration={30} group />}
          />
          <StatCard
            delay={at(11.68)}
            accent={C.danger}
            size={62}
            label="records in the open"
            value={<CountUp to={4750000} delay={at(11.68)} duration={62} group />}
          />
        </div>
      </AbsoluteFill>
    </AbsoluteFill>
  );
};

/**
 * Scene 3 — the bug itself.
 *
 * The single most useful frame in the cold open: the actual credential, in the
 * actual bundle every visitor downloads. Every developer watching recognises it
 * instantly, which is what earns the line that follows.
 */
export const TheBug: SceneComponent = () => {
  const at = off;
  const frame = useCurrentFrame();

  return (
    <AbsoluteFill
      name="TheBug"
      style={{ alignItems: "center", justifyContent: "center", gap: 44 }}
    >
      <CodeBlock
        delay={at(0.3)}
        markAt={at(3.6)}
        accent={C.danger}
        width={1420}
        size={27}
        title="/_next/static/chunks/main.js  —  served to every visitor"
        lines={[
          { text: "const supabase = createClient(" },
          { text: '"https://mlt-prod.supabase.co",', indent: 1 },
          {
            text: '"eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9…"',
            indent: 1,
            mark: "bad",
            note: "SHIPPED TO THE BROWSER",
          },
          { text: ");" },
          { text: "" },
          {
            text: "// row level security policies: none",
            mark: "bad",
            note: "EVERY TABLE READABLE",
          },
        ]}
      />

      <div
        style={{
          display: "flex",
          alignItems: "center",
          gap: 38,
          padding: "18px 36px",
          borderRadius: 12,
          background: C.panelSoft,
          border: `1px solid ${C.danger}33`,
          opacity: interpolate(frame, [at(8.4), at(9.1)], [0, 1], {
            extrapolateLeft: "clamp",
            extrapolateRight: "clamp",
            easing: EASE,
          }),
        }}
      >
        {[
          ["reviewers", "0"],
          ["approvals", "0"],
          ["status", "merged"],
        ].map(([k, v]) => (
          <div key={k} style={{ display: "flex", alignItems: "baseline", gap: 12 }}>
            <span
              style={{
                fontFamily: F.mono,
                fontSize: 17,
                letterSpacing: 3,
                textTransform: "uppercase",
                color: C.gray,
              }}
            >
              {k}
            </span>
            <span
              style={{
                fontFamily: F.bold,
                fontSize: 34,
                color: v === "merged" ? C.danger : C.white,
              }}
            >
              {v}
            </span>
          </div>
        ))}
      </div>
    </AbsoluteFill>
  );
};

/** The dismissals, as they actually arrive: fast, overlapping, from everywhere. */
const DISMISSALS: { t: string; x: number; y: number; s: number; d: number }[] = [
  { t: "that’s one guy", x: 6, y: 4, s: 40, d: 0.5 },
  { t: "he’s not a real developer", x: 52, y: 13, s: 44, d: 0.9 },
  { t: "this proves nothing", x: 14, y: 26, s: 38, d: 1.4 },
  { t: "skill issue", x: 66, y: 34, s: 36, d: 1.9 },
  { t: "no real dev ships like that", x: 4, y: 46, s: 34, d: 2.3 },
  { t: "cope", x: 74, y: 55, s: 46, d: 2.8 },
  { t: "one bad founder ≠ the industry", x: 20, y: 63, s: 36, d: 3.3 },
  { t: "he’s not a real developer", x: 58, y: 74, s: 34, d: 3.8 },
  { t: "vibe coding is fine actually", x: 8, y: 82, s: 34, d: 4.3 },
];

export const NotOneGuy: SceneComponent = () => {
  const at = off;
  const frame = useCurrentFrame();

  const kill = interpolate(frame, [at(5.6), at(6.6)], [0, 1], {
    extrapolateLeft: "clamp",
    extrapolateRight: "clamp",
    easing: EASE,
  });

  return (
    <AbsoluteFill name="NotOneGuy">
      {DISMISSALS.map((d, i) => {
        const e = interpolate(frame, [at(d.d), at(d.d + 0.3)], [0, 1], {
          extrapolateLeft: "clamp",
          extrapolateRight: "clamp",
          easing: EASE,
        });
        return (
          <div
            key={`${d.t}-${i}`}
            style={{
              position: "absolute",
              left: `${d.x}%`,
              top: `${d.y}%`,
              padding: "14px 26px",
              borderRadius: 14,
              background: C.panel,
              border: "1px solid rgba(255,255,255,0.07)",
              fontFamily: F.regular,
              fontSize: d.s,
              color: C.gray,
              whiteSpace: "nowrap",
              opacity: e * (1 - kill * 0.86),
              filter: `grayscale(${kill}) blur(${kill * 2}px)`,
            }}
          >
            “{d.t}”
          </div>
        );
      })}

      <AbsoluteFill style={{ alignItems: "center", justifyContent: "center" }}>
        <Title delay={at(7.0)} size={104} accent={C.neon}>
          It’s also false.
        </Title>
      </AbsoluteFill>
    </AbsoluteFill>
  );
};

/**
 * Scene 5 — the scan.
 *
 * One tile per slice of the top million home pages. 95.9% flip red, leaving a
 * thin scatter of survivors: proportion and scale land in the same image, which
 * a bar chart cannot do. Then we cut to WebAIM's own trend line so the claim
 * stays checkable.
 */
export const TheMillion: SceneComponent = () => {
  const at = off;
  const cut = at(14.2);

  return (
    <AbsoluteFill name="TheMillion">
      <Beat from={0} duration={cut} style={{ padding: "80px 120px" }}>
        <AbsoluteFill
          style={{ alignItems: "center", justifyContent: "center", gap: 44 }}
        >
          <div
            style={{
              fontFamily: F.mono,
              fontSize: 22,
              letterSpacing: 5,
              textTransform: "uppercase",
              color: C.gray,
            }}
          >
            the top 1,000,000 home pages on the internet
          </div>

          <TileField
            cols={78}
            rows={24}
            ratio={0.959}
            from={at(6.4)}
            to={at(10.4)}
            seed={11}
            style={{ maxWidth: 1560 }}
          />

          <div style={{ display: "flex", gap: 130, alignItems: "flex-start" }}>
            <StatCard
              delay={at(6.6)}
              accent={C.danger}
              size={100}
              label="fail WCAG"
              value={
                <CountUp
                  to={95.9}
                  decimals={1}
                  suffix="%"
                  delay={at(6.6)}
                  duration={44}
                />
              }
            />
            <StatCard
              delay={at(10.2)}
              accent={C.white}
              size={100}
              label="errors per page  ·  +10.1% in a year"
              value={
                <CountUp to={56.1} decimals={1} delay={at(10.2)} duration={34} />
              }
            />
          </div>
        </AbsoluteFill>
      </Beat>

      <Beat from={cut} duration={at(22.34) - cut}>
        <AbsoluteFill
          style={{ alignItems: "center", justifyContent: "center", gap: 38 }}
        >
          {/* The real trend line, noise and all. WebAIM's own numbers are more
              credible than a tidied-up version, and the 2025→2026 rise is the
              point. Caption names exactly what is plotted. */}
          <SourceFrame
            src="resources/yt-video-2/charts/webaim-2026-home-page-errors.png"
            source="WebAIM Million · average errors per home page, 2019–2026"
            accent={C.danger}
            width={1320}
            height={440}
            delay={4}
          />
          <Title delay={at(19.0) - cut} size={58} accent={C.danger}>
            Worse for the first time in six years.
          </Title>
        </AbsoluteFill>
      </Beat>
    </AbsoluteFill>
  );
};

/**
 * WebAIM naming AI-assisted coding — shown inside their own report rather
 * than as floating text, because "the data source said it" is the entire
 * weight of the claim and a document makes that instantly legible.
 */
export const WebAIMQuote: SceneComponent = () => {
  const at = off;
  const frame = useCurrentFrame();

  const hl = interpolate(frame, [at(8.6), at(9.9)], [0, 100], {
    extrapolateLeft: "clamp",
    extrapolateRight: "clamp",
    easing: EASE,
  });

  return (
    <AbsoluteFill
      name="WebAIMQuote"
      style={{ alignItems: "center", justifyContent: "center", gap: 34 }}
    >
      <div style={{ display: "flex", gap: 16 }}>
        {["not a pundit", "not a YouTuber", "the people who run the scan"].map(
          (t, i) => {
            const e = interpolate(
              frame,
              [at(3.0 + i * 0.85), at(3.5 + i * 0.85)],
              [0, 1],
              { extrapolateLeft: "clamp", extrapolateRight: "clamp", easing: EASE },
            );
            const last = i === 2;
            return (
              <div
                key={t}
                style={{
                  padding: "11px 24px",
                  borderRadius: 999,
                  border: `1px solid ${last ? C.neon : "rgba(255,255,255,0.12)"}`,
                  background: last ? `${C.neon}12` : "transparent",
                  fontFamily: F.mono,
                  fontSize: 20,
                  letterSpacing: 2,
                  textTransform: "uppercase",
                  color: last ? C.neon : C.gray,
                  textDecoration: last ? "none" : "line-through",
                  opacity: e,
                  boxShadow: last ? glow(C.neon, 0.6) : undefined,
                }}
              >
                {t}
              </div>
            );
          },
        )}
      </div>

      <AppWindow
        url="webaim.org/projects/million"
        accent={C.danger}
        width={1420}
        height={470}
        delay={at(6.0)}
      >
        <div style={{ padding: "34px 46px" }}>
          <div style={{ fontFamily: F.bold, fontSize: 40, color: C.white }}>
            The WebAIM Million — 2026
          </div>
          <div
            style={{
              fontFamily: F.mono,
              fontSize: 18,
              letterSpacing: 3,
              textTransform: "uppercase",
              color: C.gray,
              marginTop: 8,
            }}
          >
            an accessibility analysis of the top 1,000,000 home pages
          </div>

          <div
            style={{
              marginTop: 30,
              fontFamily: F.regular,
              fontSize: 33,
              lineHeight: 1.5,
              color: C.gray,
            }}
          >
            These trends likely reflect broader shifts in web development
            including{" "}
            <span
              style={{
                // Multi-line highlight: an absolutely positioned rectangle only
                // covers one line fragment, so paint it as a cloned inline
                // background instead.
                background: `linear-gradient(${C.danger}33, ${C.danger}33)`,
                boxDecorationBreak: "clone",
                WebkitBoxDecorationBreak: "clone",
                borderRadius: 5,
                padding: "3px 4px",
                boxShadow: `inset 0 -3px 0 ${C.danger}`,
                color: hl > 55 ? C.white : C.gray,
                fontWeight: hl > 55 ? 700 : 400,
                opacity: hl / 100,
              }}
            >
              increased reliance on 3rd party frameworks and libraries and
              automated or AI-assisted coding practices
            </span>{" "}
            (“vibe coding”).
          </div>
        </div>
      </AppWindow>
    </AbsoluteFill>
  );
};

/** Everything the film is about to prove, previewed in three seconds. This is
 * the retention gate — the audience needs to see the receipts exist. */
const RECEIPTS: { src: string; v: string; k: string }[] = [
  { src: "WebAIM 2026", v: "95.9%", k: "of the web fails WCAG" },
  { src: "DORA 2026", v: "≤10%", k: "AI gain on real codebases" },
  { src: "Faros AI", v: "+861%", k: "code churn" },
  { src: "GitClear", v: "3.8%", k: "refactoring left" },
  { src: "Veracode", v: "45%", k: "of AI code fails security" },
  { src: "METR", v: "−19%", k: "measured slowdown" },
  { src: "UsableNet", v: "5,114", k: "lawsuits in 2025" },
  { src: "InterviewStack", v: "0.7→18%", k: "AI skills by seniority" },
];

export const Thesis: SceneComponent = () => {
  const at = off;
  const frame = useCurrentFrame();
  const cut1 = at(8.1);
  const cut2 = at(18.6);

  return (
    <AbsoluteFill name="Thesis">
      {/* what this video will not claim */}
      <Beat from={0} duration={cut1}>
        <AbsoluteFill
          style={{ alignItems: "center", justifyContent: "center", gap: 40 }}
        >
          <div
            style={{
              fontFamily: F.mono,
              fontSize: 21,
              letterSpacing: 5,
              textTransform: "uppercase",
              color: C.gray,
            }}
          >
            what this video will not claim
          </div>
          {[
            { t: "“AI can’t build a user interface”", d: 3.2 },
            { t: "“nothing has changed”", d: 5.6 },
          ].map((x) => (
            <div key={x.t} style={{ position: "relative" }}>
              <Title delay={at(x.d)} size={62}>
                {x.t}
              </Title>
              <div
                style={{
                  position: "absolute",
                  left: -10,
                  right: -10,
                  top: "52%",
                  height: 5,
                  borderRadius: 4,
                  background: C.danger,
                  boxShadow: glow(C.danger, 0.9),
                  transformOrigin: "left center",
                  scale: `${interpolate(frame, [at(x.d + 0.8), at(x.d + 1.4)], [0, 1], {
                    extrapolateLeft: "clamp",
                    extrapolateRight: "clamp",
                    easing: EASE,
                  })} 1`,
                }}
              />
            </div>
          ))}
        </AbsoluteFill>
      </Beat>

      {/* the honest bad news, then the receipts */}
      <Beat from={cut1} duration={cut2 - cut1}>
        <AbsoluteFill
          style={{ alignItems: "center", justifyContent: "center", gap: 34 }}
        >
          <div
            style={{
              fontFamily: F.mono,
              fontSize: 21,
              letterSpacing: 5,
              textTransform: "uppercase",
              color: C.danger,
              opacity: interpolate(frame, [at(8.4) - cut1, at(9.0) - cut1], [0, 1], {
                extrapolateLeft: "clamp",
                extrapolateRight: "clamp",
              }),
            }}
          >
            receipts
          </div>

          <div
            style={{
              display: "grid",
              gridTemplateColumns: "repeat(4, 392px)",
              gap: 20,
            }}
          >
            {RECEIPTS.map((r, i) => (
              <div
                key={r.src}
                style={{
                  padding: "22px 24px",
                  borderRadius: 14,
                  background: C.panelSoft,
                  border: `1px solid ${C.neon}2e`,
                  opacity: interpolate(
                    frame,
                    [at(9.0 + i * 0.28) - cut1, at(9.3 + i * 0.28) - cut1],
                    [0, 1],
                    { extrapolateLeft: "clamp", extrapolateRight: "clamp" },
                  ),
                  translate: `0px ${interpolate(
                    frame,
                    [at(9.0 + i * 0.28) - cut1, at(9.4 + i * 0.28) - cut1],
                    [14, 0],
                    { extrapolateLeft: "clamp", extrapolateRight: "clamp", easing: EASE },
                  )}px`,
                }}
              >
                <div
                  style={{
                    fontFamily: F.mono,
                    fontSize: 16,
                    letterSpacing: 2.5,
                    textTransform: "uppercase",
                    color: C.gray,
                  }}
                >
                  {r.src}
                </div>
                <div
                  style={{
                    fontFamily: F.bold,
                    fontSize: 62,
                    color: C.white,
                    lineHeight: 1.1,
                    marginTop: 6,
                    textShadow: textGlow(C.neon, 0.6),
                  }}
                >
                  {r.v}
                </div>
                <div
                  style={{
                    fontFamily: F.regular,
                    fontSize: 21,
                    color: C.gray,
                    marginTop: 4,
                  }}
                >
                  {r.k}
                </div>
              </div>
            ))}
          </div>
        </AbsoluteFill>
      </Beat>

      {/* the split */}
      <Beat from={cut2} duration={at(25.05) - cut2}>
        <AbsoluteFill
          style={{ alignItems: "center", justifyContent: "center", gap: 54 }}
        >
          <Title delay={0} size={92}>
            Frontend isn’t dying.
          </Title>

          <div style={{ display: "flex", gap: 30, width: 1460 }}>
            {[
              { k: "implementation", v: "shrinking", c: C.ai, d: 1.4 },
              { k: "ownership", v: "growing", c: C.neon, d: 1.9 },
            ].map((s) => (
              <div
                key={s.k}
                style={{
                  flex: 1,
                  padding: "36px 34px",
                  borderRadius: 16,
                  background: `${s.c}0e`,
                  border: `1px solid ${s.c}44`,
                  boxShadow: glow(s.c, 0.5),
                  opacity: interpolate(frame, [at(18.6 + s.d) - cut2, at(19.2 + s.d) - cut2], [0, 1], {
                    extrapolateLeft: "clamp",
                    extrapolateRight: "clamp",
                    easing: EASE,
                  }),
                }}
              >
                <div
                  style={{
                    fontFamily: F.bold,
                    fontSize: 46,
                    color: s.c,
                    letterSpacing: 1,
                  }}
                >
                  {s.k}
                </div>
                <div
                  style={{
                    fontFamily: F.mono,
                    fontSize: 22,
                    letterSpacing: 3,
                    textTransform: "uppercase",
                    color: C.gray,
                    marginTop: 10,
                  }}
                >
                  {s.v}
                </div>
              </div>
            ))}
          </div>
        </AbsoluteFill>
      </Beat>
    </AbsoluteFill>
  );
};
