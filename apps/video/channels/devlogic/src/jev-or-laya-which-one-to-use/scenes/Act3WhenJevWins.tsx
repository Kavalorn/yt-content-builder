import React from "react";
import { AbsoluteFill, useCurrentFrame } from "remotion";
import { ChipRow } from "../../shared/Chip";
import { ContextWindow } from "../../shared/ContextWindow";
import { FlowChain } from "../../shared/FlowChain";
import { Icon, type IconName } from "../../shared/Icons";
import { Ledger } from "../../shared/Ledger";
import { Perimeter } from "../../shared/Perimeter";
import { Phase } from "../../shared/Scene";
import { StageRail } from "../../shared/StageRail";
import { SubscribeCard } from "../../shared/SubscribeCard";
import { Kicker } from "../../shared/Type";
import { UnitGrid } from "../../shared/UnitGrid";
import { C, F, glow, textGlow } from "../../shared/theme";
import { rel, type SceneComponent } from "../timeline";
import { JEV, JevMark, LAYA, LayaMark } from "../components/Marks";
import { Caps, ramp } from "../components/ui";

/** The act's three situations. The rail stays on top of each scene that
 * covers one, with that one lit. */
const SITUATIONS = [
  { label: "No labels", sub: "zero-shot" },
  { label: "Long inputs", sub: "context" },
  { label: "No GPU team", sub: "operations" },
];

const Situations: React.FC<{ active: number; activeAt: number; delay?: number }> = ({
  active,
  activeAt,
  delay = 0,
}) => (
  <StageRail
    stages={SITUATIONS}
    active={active}
    activeAt={activeAt}
    done={Array.from({ length: active }, (_, i) => i)}
    delay={delay}
    stagger={active === 0 ? 10 : 0}
    width={1400}
    accent={JEV}
    size={24}
  />
);

// ── ZeroShot ─────────────────────────────────────────────────────

export const ZeroShot: SceneComponent = ({ start }) => {
  const r = rel(start);
  const frame = useCurrentFrame();
  const b = r(150.02);
  const c = r(156.72);
  const zs = ramp(frame, r(150.2), 14);

  return (
    <AbsoluteFill>
      <Phase from={0} to={r(144.14) + 4}>
        <div style={{ display: "flex", flexDirection: "column", alignItems: "center", gap: 36 }}>
          <Kicker delay={r(141.72)} accent={JEV}>
            When it wins outright
          </Kicker>
          <JevMark size={150} delay={r(142.2)} />
        </div>
      </Phase>

      <AbsoluteFill style={{ justifyContent: "flex-start", alignItems: "center", paddingTop: 150 }}>
        <Situations active={0} activeAt={r(145.8)} delay={r(144.14)} />
      </AbsoluteFill>

      <Phase from={r(145.8)} to={b + 6} style={{ paddingTop: 200 }}>
        <Ledger
          width={1100}
          size={40}
          accent={JEV}
          items={[
            { label: "Labelled data", sub: "none on hand", at: r(146.5), state: "missing", missAt: r(147.6) },
            { label: "Someone to fine-tune", sub: "no ML team", at: r(148.1), state: "missing", missAt: r(149.0) },
          ]}
        />
      </Phase>

      <Phase from={b} to={c + 6} style={{ paddingTop: 200 }}>
        <div style={{ display: "flex", flexDirection: "column", alignItems: "center", gap: 60 }}>
          <div
            style={{
              display: "flex",
              alignItems: "center",
              gap: 20,
              padding: "14px 30px",
              borderRadius: 999,
              border: `2px solid ${JEV}`,
              boxShadow: glow(JEV, 0.6),
              opacity: zs,
              translate: `0px ${(1 - zs) * 12}px`,
            }}
          >
            <Icon name="sparkle" size={34} color={JEV} />
            <Caps color={C.white} size={26}>
              zero-shot · no training step
            </Caps>
          </div>
          <FlowChain
            accent={JEV}
            nodeWidth={380}
            delays={[r(152.64), r(154.0), r(155.3)]}
            nodes={[
              { label: "Describe choices", sub: "labels + meaning" },
              { label: "Call the API", sub: "one request" },
              { label: "Decision", sub: "one label back", accent: JEV },
            ]}
          />
        </div>
      </Phase>

      <Phase from={c} to={r(159.94)} style={{ paddingTop: 200 }}>
        <div style={{ display: "flex", alignItems: "center", gap: 90 }}>
          <UnitGrid
            cols={17}
            rows={15}
            cell={24}
            gap={6}
            lit={255}
            litOver={26}
            accent={JEV}
            delay={c + 2}
            marks={[{ index: 138, color: C.white, at: c + 40 }]}
          />
          <div style={{ display: "flex", flexDirection: "column", gap: 12 }}>
            <div
              style={{
                fontFamily: F.display,
                fontSize: 170,
                lineHeight: 1,
                color: JEV,
                textShadow: textGlow(JEV, 1),
              }}
            >
              255
            </div>
            <Caps size={24}>options · one call</Caps>
          </div>
        </div>
      </Phase>
    </AbsoluteFill>
  );
};

// ── LongInputs ───────────────────────────────────────────────────
// Three kinds of long input, each drawn as its own texture, and the one line
// near the bottom of each that decides the case.

const DocColumn: React.FC<{
  icon: IconName;
  title: string;
  at: number;
  flipAt: number;
  where: string;
  children: (flip: number) => React.ReactNode;
}> = ({ icon, title, at, flipAt, where, children }) => {
  const frame = useCurrentFrame();
  const e = ramp(frame, at, 16);
  const flip = ramp(frame, flipAt, 14);
  return (
    <div
      style={{
        width: 470,
        height: 600,
        boxSizing: "border-box",
        padding: 30,
        borderRadius: 24,
        background: "rgba(26, 30, 35, 0.9)",
        border: `2px solid ${flip > 0 ? `${C.white}66` : "rgba(160,170,178,0.2)"}`,
        opacity: e,
        translate: `0px ${(1 - e) * 26}px`,
        display: "flex",
        flexDirection: "column",
        gap: 20,
        overflow: "hidden",
      }}
    >
      <div style={{ display: "flex", alignItems: "center", gap: 14 }}>
        <Icon name={icon} size={34} color={C.gray} />
        <div style={{ fontFamily: F.bold, fontSize: 32, color: C.white }}>{title}</div>
      </div>
      <div style={{ flex: 1, position: "relative" }}>{children(flip)}</div>
      <div style={{ display: "flex", alignItems: "center", gap: 10, opacity: flip }}>
        <Icon name="target" size={26} color={C.white} />
        <Caps color={C.white} size={19}>
          {where}
        </Caps>
      </div>
    </div>
  );
};

const lit = (flip: number): React.CSSProperties => ({
  background: flip > 0 ? C.white : "rgba(160,170,178,0.3)",
  boxShadow: flip > 0 ? `0 0 14px ${C.white}` : "none",
});

export const LongInputs: SceneComponent = ({ start }) => {
  const r = rel(start);
  const frame = useCurrentFrame();

  return (
    <AbsoluteFill style={{ justifyContent: "flex-start", alignItems: "center", paddingTop: 150 }}>
      <Situations active={1} activeAt={r(160.0)} />
      <div style={{ display: "flex", gap: 40, marginTop: 50 }}>
        <DocColumn icon="chat" title="Ticket thread" at={r(162.36)} flipAt={r(169.0)} where="message 19 of 20">
          {(flip) => (
            <div style={{ display: "flex", flexDirection: "column", gap: 7 }}>
              {Array.from({ length: 20 }).map((_, i) => {
                const mine = i % 3 === 1;
                const key = i === 18;
                return (
                  <div
                    key={i}
                    style={{
                      alignSelf: mine ? "flex-end" : "flex-start",
                      width: `${48 + ((i * 29) % 40)}%`,
                      height: 14,
                      borderRadius: 7,
                      opacity: ramp(frame, r(162.6) + i * 2, 6),
                      ...(key ? lit(flip) : { background: mine ? "rgba(21,242,214,0.18)" : "rgba(160,170,178,0.3)" }),
                    }}
                  />
                );
              })}
            </div>
          )}
        </DocColumn>

        <DocColumn icon="file" title="Contract" at={r(166.22)} flipAt={r(169.3)} where="§ 14.3 · page 31">
          {(flip) => (
            <div style={{ display: "flex", flexDirection: "column", gap: 20 }}>
              {Array.from({ length: 6 }).map((_, p) => (
                <div key={p} style={{ display: "flex", flexDirection: "column", gap: 7 }}>
                  {Array.from({ length: p === 5 ? 3 : 4 }).map((__, l) => (
                    <div
                      key={l}
                      style={{
                        height: 8,
                        borderRadius: 4,
                        width: l === 3 ? "60%" : "100%",
                        ...(p === 5 && l === 1 ? lit(flip) : { background: "rgba(160,170,178,0.3)" }),
                      }}
                    />
                  ))}
                </div>
              ))}
            </div>
          )}
        </DocColumn>

        <DocColumn icon="layers" title="Log trace" at={r(167.08)} flipAt={r(169.6)} where="line 4,812">
          {(flip) => (
            <div style={{ display: "flex", flexDirection: "column", gap: 6, fontFamily: F.mono, fontSize: 17 }}>
              {Array.from({ length: 15 }).map((_, i) => {
                const key = i === 13;
                return (
                  <div
                    key={i}
                    style={{
                      display: "flex",
                      gap: 12,
                      color: key && flip > 0 ? C.bgDeep : C.gray,
                      background: key && flip > 0 ? C.white : "transparent",
                      boxShadow: key && flip > 0 ? `0 0 14px ${C.white}` : "none",
                      borderRadius: 4,
                      padding: "0 6px",
                      opacity: key ? 1 : 0.55,
                    }}
                  >
                    <span>{`12:04:${String(10 + i * 3).padStart(2, "0")}`}</span>
                    <span>{key ? "ERR  auth revoked" : i % 4 === 0 ? "WARN retry" : "INFO ok"}</span>
                  </div>
                );
              })}
            </div>
          )}
        </DocColumn>
      </div>
    </AbsoluteFill>
  );
};

// ── WholeFile ────────────────────────────────────────────────────

export const WholeFile: SceneComponent = ({ start }) => {
  const r = rel(start);
  const frame = useCurrentFrame();
  const b = r(187.84);
  const gap = ramp(frame, r(182.3), 14);
  const ship = ramp(frame, r(192.6), 14);
  const late = ramp(frame, r(193.9), 14);

  return (
    <AbsoluteFill>
      <Phase from={0} to={b + 6}>
        <div style={{ display: "flex", flexDirection: "column", alignItems: "flex-start", gap: 30 }}>
          <ContextWindow
            width={1600}
            pages={32}
            needle={29}
            needleLabel="the clause"
            needleAt={r(184.6)}
            missLabel="never read"
            totalLabel="64K tokens · whole file"
            delay={r(172.6)}
            readers={[
              {
                label: <JevMark size={46} delay={r(172.6)} />,
                sub: "per request",
                covers: 32,
                accent: JEV,
                at: r(174.0),
              },
              {
                label: <LayaMark height={44} delay={r(176.88)} />,
                sub: "tested checkpoint",
                covers: 0.25,
                coversLabel: "512 tokens",
                accent: LAYA,
                at: r(178.4),
              },
            ]}
          />
          <div
            style={{
              marginLeft: 290,
              display: "flex",
              alignItems: "baseline",
              gap: 18,
              opacity: gap,
              translate: `0px ${(1 - gap) * 12}px`,
            }}
          >
            <div style={{ fontFamily: F.display, fontSize: 80, color: C.white }}>128×</div>
            <Caps size={22}>more text per call</Caps>
          </div>
        </div>
      </Phase>

      <Phase from={b} to={r(195.46)}>
        <div style={{ display: "flex", flexDirection: "column", alignItems: "center", gap: 70 }}>
          <div style={{ display: "flex", gap: 30 }}>
            {[
              { name: "tested", limit: "512 tokens", known: true },
              { name: "checkpoint 2", limit: "?", known: false },
              { name: "checkpoint 3", limit: "?", known: false },
            ].map((ck, i) => {
              const e = ramp(frame, b + 6 + i * 6, 14);
              return (
                <div
                  key={ck.name}
                  style={{
                    width: 420,
                    boxSizing: "border-box",
                    padding: 30,
                    borderRadius: 22,
                    border: `2px ${ck.known ? "solid" : "dashed"} ${LAYA}${ck.known ? "" : "88"}`,
                    background: "rgba(26, 30, 35, 0.9)",
                    opacity: e,
                    translate: `0px ${(1 - e) * 18}px`,
                    display: "flex",
                    flexDirection: "column",
                    gap: 16,
                  }}
                >
                  <LayaMark height={40} delay={b + 6 + i * 6} />
                  <Caps size={20}>{ck.name}</Caps>
                  <div
                    style={{
                      fontFamily: F.display,
                      fontSize: 50,
                      color: ck.known ? LAYA : C.white,
                    }}
                  >
                    {ck.limit}
                  </div>
                </div>
              );
            })}
          </div>

          <div style={{ display: "flex", alignItems: "center", gap: 28, opacity: ship }}>
            {[
              { label: "check the limit", icon: "check" as IconName, color: LAYA },
              { label: "ship", icon: "bolt" as IconName, color: C.white },
            ].map((s, i) => (
              <React.Fragment key={s.label}>
                {i > 0 ? <div style={{ width: 80, height: 3, background: C.gray }} /> : null}
                <div
                  style={{
                    display: "flex",
                    alignItems: "center",
                    gap: 14,
                    padding: "18px 32px",
                    borderRadius: 999,
                    border: `2px solid ${s.color}`,
                    boxShadow: glow(s.color, 0.5),
                    fontFamily: F.bold,
                    fontSize: 34,
                    color: C.white,
                  }}
                >
                  <Icon name={s.icon} size={34} color={s.color} strokeWidth={2.2} />
                  {s.label}
                </div>
              </React.Fragment>
            ))}
            <div style={{ width: 80, height: 3, background: C.panel, opacity: late }} />
            <div
              style={{
                position: "relative",
                padding: "18px 32px",
                borderRadius: 999,
                border: `2px dashed ${C.danger}88`,
                fontFamily: F.bold,
                fontSize: 34,
                color: C.gray,
                opacity: late,
              }}
            >
              find out in prod
              <div
                style={{
                  position: "absolute",
                  left: 16,
                  right: 16,
                  top: "50%",
                  height: 4,
                  background: C.danger,
                  transformOrigin: "left center",
                  scale: `${ramp(frame, r(194.4), 12)} 1`,
                }}
              />
            </div>
          </div>
        </div>
      </Phase>
    </AbsoluteFill>
  );
};

// ── NoGpuTeam ────────────────────────────────────────────────────

export const NoGpuTeam: SceneComponent = ({ start }) => {
  const r = rel(start);

  return (
    <AbsoluteFill style={{ justifyContent: "flex-start", alignItems: "center", paddingTop: 150 }}>
      <Situations active={2} activeAt={r(195.5)} />
      <Perimeter
        style={{ marginTop: 40 }}
        width={1600}
        height={580}
        delay={r(195.8)}
        insideLabel="Your team"
        outsideLabel="TypeSafe"
        items={[
          { label: "Your app", sub: "calls the API", icon: "box", side: "inside", y: 0.3, at: r(196.0) },
          { label: "GPU team", sub: "nobody", icon: "users", side: "inside", y: 0.55, at: r(196.6), dim: true },
          { label: "Provisioning", icon: "server", side: "outside", y: 0.24, at: r(198.4), accent: JEV },
          { label: "Checkpoint updates", icon: "repeat", side: "outside", y: 0.46, at: r(199.8), accent: JEV },
          { label: "Inference monitoring", icon: "chart", side: "outside", y: 0.68, at: r(201.3), accent: JEV },
        ]}
        packets={[{ label: "3 AM pager", from: "inside", y: 0.88, at: r(203.0), travel: 40, color: JEV }]}
      />
    </AbsoluteFill>
  );
};

// ── Subscribe ────────────────────────────────────────────────────

export const Subscribe: SceneComponent = ({ start }) => {
  const r = rel(start);
  return (
    <AbsoluteFill style={{ justifyContent: "center", alignItems: "center" }}>
      <div style={{ display: "flex", flexDirection: "column", alignItems: "center", gap: 60 }}>
        <SubscribeCard delay={r(205.4)} pressAt={r(208.2)} />
        <ChipRow
          items={["model choice", "hosting", "evaluation", "cost"]}
          delay={r(209.6)}
          stagger={6}
          size={28}
        />
      </div>
    </AbsoluteFill>
  );
};

// ── NotAllowed ───────────────────────────────────────────────────
// Same line, seen from the other side: the data tries to reach the hosted
// model and stops against the rail.

export const NotAllowed: SceneComponent = ({ start }) => {
  const r = rel(start);
  const frame = useCurrentFrame();
  const policy = ramp(frame, r(218.9), 12);
  const w = 1600;
  const h = 600;

  return (
    <AbsoluteFill style={{ justifyContent: "center", alignItems: "center" }}>
      <div style={{ position: "relative", width: w, height: h }}>
        <Perimeter
          width={w}
          height={h}
          delay={r(213.6)}
          items={[
            { label: "Customer data", sub: "tickets · records", icon: "database", side: "inside", y: 0.3, at: r(214.2) },
            { label: "Jev", sub: "hosted API", icon: "cloud", side: "outside", y: 0.5, at: r(215.1), accent: JEV },
          ]}
          packets={[{ label: "request", from: "inside", y: 0.5, at: r(216.6), travel: r(218.32) - r(216.6), blocked: true }]}
        />
        <div
          style={{
            position: "absolute",
            left: w / 2,
            top: h * 0.5 + 50,
            translate: "-50% 0px",
            opacity: policy,
          }}
        >
          <Caps color={C.danger} size={20}>
            data policy
          </Caps>
        </div>
      </div>
    </AbsoluteFill>
  );
};
