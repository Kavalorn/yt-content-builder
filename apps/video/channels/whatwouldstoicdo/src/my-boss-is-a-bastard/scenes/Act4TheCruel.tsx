/**
 * Act 4 · The Cruel (210.16–283.27s): коли хаос стає жорстокістю. Список
 * «розет», цитата Марка Аврелія з підписом, «тиха книга» (ledger) і
 * однорідка пауза-зброя.
 */
import { AbsoluteFill, useCurrentFrame } from "remotion";
import { inkIn, stampIn, strikeX, wipeX } from "../../shared/motion";
import { Chip, InkIn, Kicker, PaperCard, Stamp } from "../../shared/paper";
import { ACCENT, BODY_FONT, DISPLAY_FONT, GOLD, PAPER, TEXT_FAINT, TEXT_INK } from "../../shared/theme";
import { off, rel, type SceneComponent } from "../timeline";

/* ───────────────────── a4-1 · Not Just Chaotic ───────────────────── */

export const NotJustChaotic: SceneComponent = ({ start }) => {
  const frame = useCurrentFrame();
  const t = rel(start);
  const cuts = [
    { at: 213.42, label: "public snap" },
    { at: 216.9, label: "credit — gone by report" },
    { at: 220.4, label: "“that’s not the point.” mid-sentence" },
  ];
  return (
    <AbsoluteFill style={{ display: "flex", flexDirection: "column", alignItems: "center", justifyContent: "center", gap: 40 }}>
      <div style={{ ...inkIn(frame, off(0.1), 8), fontFamily: BODY_FONT, fontStyle: "italic", fontSize: 32, color: TEXT_FAINT }}>
        not just chaotic —
      </div>
      <div style={{ ...inkIn(frame, off(0.6), 10), fontFamily: DISPLAY_FONT, fontWeight: 700, fontSize: 190, color: ACCENT, letterSpacing: "0.03em", lineHeight: 0.95 }}>
        CRUEL.
      </div>
      <div style={{ display: "flex", flexDirection: "column", gap: 16, marginTop: 8, alignItems: "flex-start" }}>
        {cuts.map((c) => (
          <div key={c.label} style={{ ...inkIn(frame, t(c.at), 8), display: "flex", alignItems: "center", gap: 18 }}>
            <div style={{ width: 3, height: 40, background: ACCENT, opacity: 0.85 }} />
            <span style={{ fontFamily: DISPLAY_FONT, fontStyle: "italic", fontWeight: 600, fontSize: 46, color: PAPER }}>{c.label}</span>
          </div>
        ))}
      </div>
    </AbsoluteFill>
  );
};

/* ────────────────── a4-2 · Written To Himself ────────────────── */

export const WrittenToHimself: SceneComponent = ({ start }) => {
  const frame = useCurrentFrame();
  const t = rel(start);
  return (
    <AbsoluteFill style={{ display: "flex", flexDirection: "column", alignItems: "center", justifyContent: "center", gap: 36 }}>
      <InkIn frame={frame} at={off(0.2)}>
        <Kicker color={PAPER}>two thousand years old?</Kicker>
      </InkIn>
      <InkIn frame={frame} at={off(0.6)}>
        <div style={{ fontFamily: BODY_FONT, fontStyle: "italic", fontSize: 38, color: TEXT_FAINT, textAlign: "center" }}>
          the book won't file it for you.
        </div>
      </InkIn>
      <PaperCard width={880} frame={frame} at={t(232.2)} rotate={-0.4} style={{ alignItems: "center", gap: 16 }}>
        <div style={{ fontFamily: DISPLAY_FONT, fontWeight: 700, fontSize: 78, letterSpacing: "0.04em", textTransform: "uppercase" }}>Marcus Aurelius</div>
        <div style={{ display: "flex", gap: 16 }}>
          <Chip frame={frame} at={t(233.2)} size={22} color={TEXT_FAINT} bg="rgba(43,36,24,0.06)">
            plague
          </Chip>
          <Chip frame={frame} at={t(233.8)} size={22} color={TEXT_FAINT} bg="rgba(43,36,24,0.06)">
            war
          </Chip>
          <Chip frame={frame} at={t(234.4)} size={22} color={TEXT_FAINT} bg="rgba(43,36,24,0.06)">
            betrayal
          </Chip>
        </div>
        <div style={{ width: "100%", height: 2, background: "rgba(43,36,24,0.3)", ...wipeX(frame, t(234.9), 10) }} />
        <div style={{ ...inkIn(frame, t(235.4), 8), fontFamily: BODY_FONT, fontSize: 28, fontStyle: "italic", textAlign: "center" }}>
          written to himself — never to be read
        </div>
      </PaperCard>
    </AbsoluteFill>
  );
};

/* ───────────────────────── a4-3 · The Quote ───────────────────────── */

export const TheQuote: SceneComponent = ({ start }) => {
  const frame = useCurrentFrame();
  const t = rel(start);
  const lines: Array<[number, string, number]> = [
    [239.38, "People will try to hurt you.", 58],
    [241.16, "They will.", 58],
    [241.54, "Let that be true.", 58],
    [244.82, "It must stop costing you your dignity.", 58],
  ];
  return (
    <AbsoluteFill style={{ display: "flex", alignItems: "center", justifyContent: "center" }}>
      <PaperCard width={1180} frame={frame} at={off(0.2)} rotate={-0.3} style={{ gap: 14, padding: "64px 84px" }}>
        <div style={{ fontFamily: DISPLAY_FONT, fontSize: 120, lineHeight: 0.4, color: ACCENT, opacity: 0.6 }}>“</div>
        {lines.map(([at, text, size]) => (
          <div key={text} style={{ ...inkIn(frame, t(at), 10), fontFamily: DISPLAY_FONT, fontStyle: "italic", fontWeight: 600, fontSize: size, lineHeight: 1.3, color: TEXT_INK }}>
            {text}
          </div>
        ))}
        <div style={{ ...inkIn(frame, t(246.6), 8), marginTop: 10, display: "flex", alignItems: "center", gap: 14 }}>
          <div style={{ width: 56, height: 2, background: GOLD }} />
          <span style={{ fontFamily: BODY_FONT, fontWeight: 600, fontSize: 24, letterSpacing: "0.24em", textTransform: "uppercase", color: TEXT_FAINT }}>
            Marcus Aurelius · Meditations
          </span>
        </div>
      </PaperCard>
    </AbsoluteFill>
  );
};

/* ───────────────────────── a4-4 · The Ledger ───────────────────────── */

export const TheLedger: SceneComponent = ({ start }) => {
  const frame = useCurrentFrame();
  const t = rel(start);
  return (
    <AbsoluteFill style={{ display: "flex", flexDirection: "column", alignItems: "center", justifyContent: "center", gap: 30 }}>
      <div style={{ display: "flex", alignItems: "baseline", gap: 26, ...inkIn(frame, off(0.2), 10) }}>
        <span style={{ fontFamily: DISPLAY_FONT, fontWeight: 700, fontSize: 96, color: PAPER }}>THE QUIET LEDGER.</span>
        <span style={{ fontFamily: BODY_FONT, fontStyle: "italic", fontSize: 30, color: TEXT_FAINT }}>page by page</span>
      </div>
      <PaperCard width={1040} frame={frame} at={t(251.46)} rotate={-0.3} style={{ padding: "36px 52px" }}>
        <div style={{ display: "grid", gridTemplateColumns: "150px 1fr 1.4fr 150px", gap: 18, fontFamily: BODY_FONT, fontWeight: 600, fontSize: 20, letterSpacing: "0.18em", textTransform: "uppercase", color: TEXT_FAINT }}>
          <span>date</span>
          <span>event</span>
          <span>what he said</span>
          <span>cost</span>
        </div>
        <div style={{ width: "100%", height: 2, background: "rgba(43,36,24,0.4)", ...wipeX(frame, t(252.4), 8), marginTop: 10 }} />
        {[0, 1, 2].map((i) => (
          <div key={i} style={{ height: 54, borderBottom: "1px solid rgba(43,36,24,0.16)", ...wipeX(frame, t(253.4 + i * 0.8), 8) }} />
        ))}
        <div style={{ marginTop: 18, alignSelf: "flex-start" }}>
          <Stamp frame={frame} at={t(255.2)} size={34} rotate={-3}>
            facts only
          </Stamp>
        </div>
      </PaperCard>
      <div style={{ display: "flex", gap: 22, alignItems: "center" }}>
        <span style={{ position: "relative", ...inkIn(frame, t(256.4), 8), fontFamily: DISPLAY_FONT, fontStyle: "italic", fontWeight: 600, fontSize: 36, color: TEXT_INK }}>
          “psycho?”
          <div style={{ position: "absolute", left: -4, right: -4, top: "50%", height: 3, background: "#A8502F", ...strikeX(frame, t(257.2), 8) }} />
        </span>
        <Chip frame={frame} at={t(260.28)} size={24} color={PAPER} bg="rgba(180,69,46,0.16)">
          anger = fog
        </Chip>
        <Chip frame={frame} at={t(261.2)} size={24} color={PAPER} bg="rgba(163,130,62,0.18)">
          ledger = paper
        </Chip>
      </div>
    </AbsoluteFill>
  );
};

/* ───────────────────────── a4-5 · One Sentence ───────────────────────── */

export const OneSentence: SceneComponent = ({ start }) => {
  const frame = useCurrentFrame();
  const t = rel(start);
  return (
    <AbsoluteFill style={{ display: "flex", flexDirection: "column", alignItems: "center", justifyContent: "center", gap: 40 }}>
      <InkIn frame={frame} at={off(0.2)}>
        <Kicker color={PAPER}>one day, it becomes</Kicker>
      </InkIn>
      <div style={{ display: "flex", gap: 34 }}>
        <PaperCard width={520} frame={frame} at={t(263.92)} rotate={-0.5} style={{ alignItems: "center", gap: 10, padding: "44px 40px" }}>
          <div style={{ fontFamily: DISPLAY_FONT, fontWeight: 700, fontSize: 46, color: GOLD }}>A</div>
          <div style={{ fontFamily: DISPLAY_FONT, fontWeight: 600, fontSize: 46, textAlign: "center", lineHeight: 1.2 }}>a clean HR file</div>
        </PaperCard>
        <PaperCard width={520} frame={frame} at={t(265.2)} dim rotate={0.5} style={{ alignItems: "center", gap: 10, padding: "44px 40px" }}>
          <div style={{ fontFamily: DISPLAY_FONT, fontWeight: 700, fontSize: 46, color: ACCENT }}>B</div>
          <div style={{ fontFamily: DISPLAY_FONT, fontWeight: 600, fontSize: 46, textAlign: "center", lineHeight: 1.2 }}>leaving on purpose — eyes open</div>
        </PaperCard>
      </div>
      <div style={{ ...inkIn(frame, t(272.14), 8), fontFamily: BODY_FONT, fontStyle: "italic", fontSize: 34, color: TEXT_FAINT }}>
        the moment needs: one line.
      </div>
    </AbsoluteFill>
  );
};

/* ───────────────────────── a4-6 · The Pause ───────────────────────── */

export const ThePause: SceneComponent = ({ start }) => {
  const frame = useCurrentFrame();
  const t = rel(start);
  return (
    <AbsoluteFill style={{ display: "flex", flexDirection: "column", alignItems: "center", justifyContent: "center", gap: 36 }}>
      <PaperCard width={1040} frame={frame} at={off(0.3)} rotate={-0.3} style={{ gap: 18, padding: "52px 72px" }}>
        <Kicker>the sentence:</Kicker>
        <div style={{ fontFamily: DISPLAY_FONT, fontStyle: "italic", fontWeight: 600, fontSize: 54, lineHeight: 1.3 }}>
          “When you speak to me like that, I pause
          <br />
          this conversation — until you don't.”
        </div>
      </PaperCard>
      <div style={{ ...stampIn(frame, t(279.68), 5, -2) }}>
        <div style={{ border: "3px solid #A8502F", borderRadius: 8, padding: "10px 30px", boxShadow: "inset 0 0 0 1.5px #A8502F55" }}>
          <span style={{ fontFamily: DISPLAY_FONT, fontWeight: 700, fontSize: 40, letterSpacing: "0.06em", color: "#A8502F", textTransform: "uppercase" }}>and it holds.</span>
        </div>
      </div>
      <div style={{ display: "flex", gap: 40, alignItems: "baseline", marginTop: 4 }}>
        <div
          style={{
            fontFamily: DISPLAY_FONT,
            fontWeight: 700,
            fontSize: 118,
            color: PAPER,
            letterSpacing: "0.04em",
            opacity: 1 - Math.max(0, Math.min(1, (frame - t(282.2)) / 12)),
          }}
        >
          STILLNESS.
        </div>
        <div style={{ ...inkIn(frame, t(282.42), 10), fontFamily: DISPLAY_FONT, fontWeight: 700, fontSize: 118, color: ACCENT, letterSpacing: "0.04em" }}>WEAPON.</div>
      </div>
    </AbsoluteFill>
  );
};
