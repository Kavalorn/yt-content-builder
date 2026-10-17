import React from "react";
import { AbsoluteFill, useCurrentFrame } from "remotion";
import { Icon, type IconName } from "../../shared/Icons";
import { Phase } from "../../shared/Scene";
import { SpeedupBars, type SpeedupRow } from "../../shared/SpeedupBars";
import { CountUp } from "../../shared/Stat";
import { Kicker } from "../../shared/Type";
import { C, EASE_IO, F, glow, textGlow } from "../../shared/theme";
import { Brand, GIT, GIT_LIGHT, GitTag, NodeBox, SourceLine, ramp } from "../components/kit";
import { off, rel, type SceneComponent } from "../timeline";

const SOURCE = "Anthropic engineering blog · median time, monorepo";

const Field: React.FC<{ k: string; children: React.ReactNode; o: number }> = ({ k, children, o }) => (
  <div style={{ display: "flex", alignItems: "center", gap: 20, opacity: o, minHeight: 44 }}>
    <span style={{ width: 170, fontFamily: F.mono, fontSize: 23, color: C.gray }}>{k}</span>
    <span style={{ fontFamily: F.mono, fontSize: 26, color: C.white, display: "flex", alignItems: "center", gap: 12 }}>
      {children}
    </span>
  </div>
);

export const Changeset: SceneComponent = ({ start }) => {
  const r = rel(start);
  const frame = useCurrentFrame();
  const tree = Array.from({ length: 11 }, (_, i) => i);
  const files = [
    { path: "docs/guide.md", kind: "regular", hash: "9f2c…e41a", at: r(230.4) },
    { path: "src/legacy.rs", kind: "deleted", hash: null, at: r(230.9) },
    { path: "tools/build.sh", kind: "executable", hash: "51b7…0c3d", at: r(231.4) },
  ];
  const hashes = ramp(frame, r(232.6), 14);
  const locks = ramp(frame, r(234.6), 12);

  return (
    <AbsoluteFill style={{ justifyContent: "center", alignItems: "center" }}>
      <div style={{ position: "absolute", top: 110, left: 0, right: 0, display: "flex", justifyContent: "center" }}>
        <Kicker delay={r(223.1)}>the core unit</Kicker>
      </div>
      <div style={{ display: "flex", alignItems: "flex-start", gap: 90, marginTop: 60 }}>
        {/* git commit → the whole tree */}
        <div style={{ width: 560, opacity: ramp(frame, r(225.5)), display: "flex", flexDirection: "column", gap: 18 }}>
          <div style={{ display: "flex", alignItems: "center", gap: 18 }}>
            <GitTag size={36} delay={r(225.5)} />
            <span style={{ fontFamily: F.bold, fontSize: 34, color: C.white }}>commit</span>
          </div>
          <div style={{ fontFamily: F.mono, fontSize: 22, color: C.gray }}>→ full tree snapshot</div>
          <div style={{ display: "flex", flexDirection: "column", gap: 8, marginTop: 6 }}>
            {tree.map((i) => (
              <div
                key={i}
                style={{
                  display: "flex",
                  alignItems: "center",
                  gap: 12,
                  paddingLeft: (i % 3) * 28,
                  opacity: ramp(frame, r(226.0) + i * 2, 8),
                }}
              >
                <Icon name={i % 3 === 0 ? "folder" : "file"} size={26} color={GIT_LIGHT} />
                <div style={{ height: 14, width: 160 + ((i * 47) % 160), borderRadius: 3, background: `${GIT_LIGHT}55` }} />
              </div>
            ))}
          </div>
        </div>

        {/* changeset → only what changed */}
        <div style={{ width: 1000, display: "flex", flexDirection: "column", gap: 26 }}>
          <div
            style={{
              boxSizing: "border-box",
              padding: "30px 36px",
              borderRadius: 22,
              border: `2px solid ${C.neon}`,
              background: C.panelSoft,
              boxShadow: glow(C.neon, 0.35),
              opacity: ramp(frame, r(228.9)),
              translate: `0px ${(1 - ramp(frame, r(228.9))) * 18}px`,
            }}
          >
            <div style={{ display: "flex", alignItems: "center", gap: 14, marginBottom: 18 }}>
              <Icon name="layers" size={38} color={C.neon} />
              <span style={{ fontFamily: F.bold, fontSize: 36, color: C.white }}>changeset</span>
            </div>
            <Field k="author" o={ramp(frame, r(229.2))}>
              <Brand name="claude" size={30} delay={r(229.2)} /> Claude
            </Field>
            <Field k="committer" o={ramp(frame, r(229.4))}>
              Scion
            </Field>
            <Field k="message" o={ramp(frame, r(229.6))}>
              scion-cache: serve blobs from the memory tier
            </Field>
            <Field k="parent" o={ramp(frame, r(229.8))}>
              3fa9e0c2
            </Field>
            <div style={{ fontFamily: F.mono, fontSize: 23, color: C.gray, marginTop: 12, opacity: ramp(frame, r(230.2)) }}>
              file_changes
            </div>
            {files.map((f) => {
              const o = ramp(frame, f.at);
              const del = f.kind === "deleted";
              return (
                <div
                  key={f.path}
                  style={{
                    display: "flex",
                    alignItems: "center",
                    gap: 20,
                    marginTop: 10,
                    padding: "10px 18px",
                    borderRadius: 12,
                    background: C.bgDeep,
                    opacity: o,
                    translate: `${(1 - o) * -16}px 0px`,
                  }}
                >
                  <span style={{ width: 260, fontFamily: F.mono, fontSize: 26, color: del ? C.gray : C.white, textDecoration: del ? "line-through" : "none" }}>
                    {f.path}
                  </span>
                  <span style={{ width: 170, fontFamily: F.mono, fontSize: 22, color: del ? C.danger : C.teal }}>{f.kind}</span>
                  {f.hash ? (
                    <span style={{ display: "flex", alignItems: "center", gap: 10, opacity: hashes, fontFamily: F.mono, fontSize: 24, color: C.neon }}>
                      → {f.hash}
                      <span style={{ opacity: locks }}>
                        <Icon name="lock" size={26} color={C.neon} strokeWidth={2} />
                      </span>
                    </span>
                  ) : null}
                </div>
              );
            })}
          </div>

          <div
            style={{
              display: "flex",
              alignItems: "center",
              gap: 22,
              padding: "22px 30px",
              borderRadius: 18,
              border: `2px solid ${C.teal}`,
              opacity: ramp(frame, r(233.0)),
            }}
          >
            <Icon name="cloud" size={50} color={C.neon} />
            <div>
              <div style={{ fontFamily: F.bold, fontSize: 30, color: C.white }}>Cloud Storage</div>
              <div style={{ fontFamily: F.mono, fontSize: 21, color: C.gray, marginTop: 4 }}>
                by hash · compressed · deduplicated
              </div>
            </div>
            <div
              style={{
                marginLeft: "auto",
                display: "flex",
                alignItems: "center",
                gap: 12,
                padding: "10px 22px",
                borderRadius: 999,
                background: `${C.neon}18`,
                border: `1.5px solid ${C.neon}`,
                opacity: locks,
                fontFamily: F.bold,
                fontSize: 28,
                color: C.neon,
              }}
            >
              <Icon name="lock" size={28} color={C.neon} strokeWidth={2} />
              immutable
            </div>
          </div>
        </div>
      </div>
    </AbsoluteFill>
  );
};

export const CacheAnywhere: SceneComponent = ({ start }) => {
  const r = rel(start);
  const frame = useCurrentFrame();
  const cx = 960;
  const cy = 560;
  const icons: IconName[] = ["terminal", "server", "cloud", "box", "globe", "server", "terminal", "cloud", "box", "globe"];
  const nodes = icons.map((icon, i) => {
    const a = (i / icons.length) * Math.PI * 2 - Math.PI / 2;
    return { icon, x: cx + Math.cos(a) * 620, y: cy + Math.sin(a) * 300 };
  });

  const places = [
    { label: "machine", icon: "terminal" as IconName, have: [1, 4, 5, 9, 14, 20] },
    { label: "region", icon: "globe" as IconName, have: [0, 1, 3, 4, 5, 8, 9, 11, 14, 17, 20, 22] },
    { label: "server", icon: "server" as IconName, have: [0, 2, 3, 6, 7, 10, 12, 13, 15, 18, 19, 21, 23] },
  ];

  return (
    <AbsoluteFill>
      <Phase from={0} to={r(242.52)}>
        <svg width={1920} height={1080} style={{ position: "absolute", inset: 0 }}>
          {nodes.map((n, i) => (
            <line
              key={i}
              x1={cx}
              y1={cy}
              x2={n.x}
              y2={n.y}
              stroke={C.teal}
              strokeOpacity={0.45 * ramp(frame, r(238.2) + i * 2)}
              strokeWidth={2}
              strokeDasharray="8 8"
            />
          ))}
        </svg>
        {nodes.map((n, i) => {
          const t = ramp(frame, r(238.8) + i * 3, 18, EASE_IO);
          return (
            <React.Fragment key={i}>
              <div
                style={{
                  position: "absolute",
                  left: n.x - 60,
                  top: n.y - 50,
                  width: 120,
                  height: 100,
                  borderRadius: 16,
                  border: `2px solid ${t >= 1 ? C.neon : C.teal}`,
                  background: C.bgDeep,
                  display: "flex",
                  alignItems: "center",
                  justifyContent: "center",
                  boxShadow: t >= 1 ? glow(C.neon, 0.4) : "none",
                  opacity: ramp(frame, r(237.9) + i * 2),
                }}
              >
                <Icon name={n.icon} size={46} color={t >= 1 ? C.neon : C.teal} />
              </div>
              <div
                style={{
                  position: "absolute",
                  left: cx + (n.x - cx) * t - 22,
                  top: cy + (n.y - cy) * t - 14 + (t >= 1 ? 62 : 0),
                  width: 44,
                  height: 28,
                  borderRadius: 6,
                  background: C.neon,
                  opacity: t > 0 ? 1 : 0,
                  boxShadow: glow(C.neon, 0.5),
                }}
              />
            </React.Fragment>
          );
        })}
        <div
          style={{
            position: "absolute",
            left: cx - 170,
            top: cy - 60,
            width: 340,
            height: 120,
            borderRadius: 20,
            border: `3px solid ${C.neon}`,
            background: C.bgDeep,
            boxShadow: glow(C.neon, 0.6),
            display: "flex",
            alignItems: "center",
            justifyContent: "center",
            gap: 14,
            fontFamily: F.mono,
            fontSize: 32,
            color: C.white,
          }}
        >
          <Icon name="lock" size={38} color={C.neon} strokeWidth={2} />
          9f2c…e41a
        </div>
      </Phase>

      <Phase from={r(242.52)} to={r(247.42)}>
        <div style={{ display: "flex", gap: 90 }}>
          {places.map((p, pi) => {
            const o = ramp(frame, r(242.7) + pi * 5);
            const verdict = ramp(frame, pi === 2 ? r(245.8) : r(243.8) + pi * 5, 10);
            const isServer = pi === 2;
            return (
              <div key={p.label} style={{ display: "flex", flexDirection: "column", alignItems: "center", gap: 26, opacity: o }}>
                <div style={{ display: "flex", alignItems: "center", gap: 14 }}>
                  <Icon name={p.icon} size={44} color={isServer ? C.white : C.teal} />
                  <span style={{ fontFamily: F.bold, fontSize: 40, color: C.white }}>{p.label}</span>
                </div>
                <div
                  style={{
                    display: "grid",
                    gridTemplateColumns: "repeat(6, 56px)",
                    gap: 10,
                    padding: 20,
                    borderRadius: 18,
                    border: `2px dashed ${isServer && verdict > 0 ? C.danger : GIT_LIGHT}`,
                  }}
                >
                  {Array.from({ length: 24 }, (_, i) => {
                    const has = p.have.includes(i);
                    return (
                      <div
                        key={i}
                        style={{
                          width: 56,
                          height: 56,
                          borderRadius: 8,
                          background: has ? `${C.neon}55` : "transparent",
                          border: `1.5px ${has ? "solid" : "dashed"} ${has ? C.neon : GIT}`,
                        }}
                      />
                    );
                  })}
                </div>
                <div style={{ display: "flex", alignItems: "center", gap: 12, opacity: verdict }}>
                  <Icon name="cross" size={40} color={C.danger} strokeWidth={2.6} />
                  <span style={{ fontFamily: F.mono, fontSize: 26, color: C.danger }}>complete copy</span>
                </div>
              </div>
            );
          })}
        </div>
      </Phase>
    </AbsoluteFill>
  );
};

type Tier = { x: number; boxes: { y: number; h: number; label: string; sub?: string; icon: IconName }[]; at: number; hit?: string };

export const CacheLayers: SceneComponent = ({ start }) => {
  const r = rel(start);
  const frame = useCurrentFrame();
  const W = 1720;
  const H = 640;
  const BW = 310;

  const tiers: Tier[] = [
    {
      x: 0,
      at: r(249.8),
      hit: ">99%",
      boxes: Array.from({ length: 6 }, (_, i) => ({ y: 20 + i * 100, h: 84, label: "scion-daemon", sub: "every machine", icon: "terminal" as IconName })),
    },
    {
      x: 470,
      at: r(251.6),
      hit: ">99%",
      boxes: Array.from({ length: 3 }, (_, i) => ({ y: 60 + i * 190, h: 130, label: "scion-cache", sub: "every region", icon: "globe" as IconName })),
    },
    { x: 940, at: r(253.3), hit: ">99%", boxes: [{ y: 235, h: 150, label: "scion-server", icon: "server" }] },
    {
      x: 1410,
      at: r(253.9),
      boxes: [
        { y: 110, h: 150, label: "Spanner", sub: "changesets · trees", icon: "database" },
        { y: 360, h: 150, label: "Cloud Storage", sub: "file contents", icon: "cloud" },
      ],
    },
  ];

  const flowAt = r(255.3);
  const particles = Array.from({ length: 90 }, (_, k) => ({
    born: flowAt + k * 3,
    row: (k * 7) % 6,
    level: k % 45 === 7 ? 2 : k % 15 === 4 ? 1 : 0,
  }));
  const daemonY = (row: number) => 20 + row * 100 + 42;
  const cacheY = (row: number) => 60 + Math.floor(row / 2) * 190 + 65;

  return (
    <AbsoluteFill style={{ justifyContent: "center", alignItems: "center" }}>
      <div style={{ position: "absolute", top: 110, left: 0, right: 0, display: "flex", justifyContent: "center" }}>
        <Kicker delay={r(247.5)}>layers of cache</Kicker>
      </div>
      <div style={{ position: "relative", width: W, height: H, marginTop: 60 }}>
        <svg width={W} height={H} style={{ position: "absolute", inset: 0 }}>
          {Array.from({ length: 6 }, (_, i) => (
            <line key={`a${i}`} x1={BW} y1={daemonY(i)} x2={470} y2={cacheY(i)} stroke={C.teal} strokeOpacity={0.5 * ramp(frame, r(251.8))} strokeWidth={2} />
          ))}
          {Array.from({ length: 3 }, (_, i) => (
            <line key={`b${i}`} x1={470 + BW} y1={60 + i * 190 + 65} x2={940} y2={310} stroke={C.teal} strokeOpacity={0.5 * ramp(frame, r(253.4))} strokeWidth={2} />
          ))}
          {[185, 435].map((y) => (
            <line key={`c${y}`} x1={940 + BW} y1={310} x2={1410} y2={y} stroke={C.teal} strokeOpacity={0.5 * ramp(frame, r(254.0))} strokeWidth={2} />
          ))}
          {particles.map((p, k) => {
            const t = frame - p.born;
            if (t < 0) return null;
            const leg = 22;
            const y0 = daemonY(p.row);
            // a request enters a tier at its left edge; a miss leaves from its right edge
            const starts = [
              { x: -90, y: y0 },
              { x: BW, y: y0 },
              { x: 470 + BW, y: cacheY(p.row) },
            ];
            const stops = [
              { x: 0, y: y0 },
              { x: 470, y: cacheY(p.row) },
              { x: 940, y: 310 },
            ];
            const seg = Math.floor(t / leg);
            if (seg > p.level) {
              const fade = 1 - Math.min(1, (t - (p.level + 1) * leg) / 12);
              if (fade <= 0) return null;
              const end = stops[p.level];
              return <circle key={k} cx={end.x} cy={end.y} r={10 + (1 - fade) * 16} fill="none" stroke={C.neon} strokeOpacity={fade} strokeWidth={2.5} />;
            }
            const u = (t - seg * leg) / leg;
            const a = starts[seg];
            const b = stops[seg];
            return <circle key={k} cx={a.x + (b.x - a.x) * u} cy={a.y + (b.y - a.y) * u} r={6} fill={p.level > 0 ? C.white : C.neon} />;
          })}
        </svg>
        {tiers.map((t) =>
          t.boxes.map((b, i) => {
            const o = ramp(frame, t.at + i * 2);
            return (
              <div key={`${t.x}-${i}`} style={{ position: "absolute", left: t.x, top: b.y, opacity: o, translate: `0px ${(1 - o) * 12}px` }}>
                <NodeBox label={b.label} sub={b.sub} icon={b.icon} width={BW} height={b.h} size={t.x === 0 ? 22 : 26} color={t.x >= 1410 ? GIT_LIGHT : C.neon} />
              </div>
            );
          }),
        )}
        {tiers
          .filter((t) => t.hit)
          .map((t) => (
            <div
              key={`hit-${t.x}`}
              style={{
                position: "absolute",
                left: t.x,
                width: BW,
                top: H + 18,
                textAlign: "center",
                fontFamily: F.bold,
                fontSize: 40,
                color: C.neon,
                textShadow: textGlow(C.neon, 0.7),
                opacity: ramp(frame, r(255.6) + (t.x / 470) * 6),
              }}
            >
              {t.hit} <span style={{ fontFamily: F.mono, fontSize: 22, color: C.gray }}>answered here</span>
            </div>
          ))}
      </div>
    </AbsoluteFill>
  );
};

export const Smaller: SceneComponent = ({ start }) => {
  const r = rel(start);
  const frame = useCurrentFrame();
  const drain = ramp(frame, r(263.4), off(1.4), EASE_IO);

  return (
    <AbsoluteFill style={{ justifyContent: "center", alignItems: "center" }}>
      <div style={{ position: "absolute", top: 110, left: 0, right: 0, display: "flex", justifyContent: "center" }}>
        <Kicker delay={r(260.0)}>the numbers</Kicker>
      </div>
      <div style={{ display: "flex", alignItems: "center", gap: 110, marginTop: 40 }}>
        <div style={{ display: "flex", flexDirection: "column", gap: 24, opacity: ramp(frame, r(261.2)) }}>
          <div style={{ display: "flex", alignItems: "center", gap: 18 }}>
            <GitTag size={36} delay={r(261.2)} />
            <span style={{ fontFamily: F.mono, fontSize: 28, color: C.gray }}>mirror fleet</span>
          </div>
          <div style={{ display: "grid", gridTemplateColumns: "repeat(20, 34px)", gap: 8 }}>
            {Array.from({ length: 200 }, (_, i) => {
              const keep = i === 0;
              const appear = ramp(frame, r(261.3) + (i % 20) * 0.6 + Math.floor(i / 20), 8);
              const gone = keep ? 0 : Math.max(0, Math.min(1, drain * 220 - (199 - i)));
              return (
                <div
                  key={i}
                  style={{
                    width: 34,
                    height: 34,
                    borderRadius: 5,
                    background: keep && drain > 0.5 ? C.neon : `${GIT_LIGHT}44`,
                    border: `1.5px solid ${keep && drain > 0.5 ? C.neon : GIT_LIGHT}`,
                    boxShadow: keep && drain > 0.5 ? glow(C.neon, 0.8) : "none",
                    opacity: appear * (1 - gone * 0.92),
                  }}
                />
              );
            })}
          </div>
          <div style={{ fontFamily: F.mono, fontSize: 22, color: C.gray }}>CPU + memory</div>
        </div>
        <div style={{ textAlign: "center", opacity: ramp(frame, r(263.8)) }}>
          <div style={{ fontFamily: F.bold, fontSize: 200, lineHeight: 1, color: C.neon, textShadow: textGlow(C.neon, 1) }}>200×</div>
          <div style={{ fontFamily: F.mono, fontSize: 32, color: C.white, marginTop: 16 }}>smaller</div>
        </div>
      </div>
    </AbsoluteFill>
  );
};

const devRows = (r: (t: number) => number): SpeedupRow[] => {
  const base = r(267.3);
  const rest = r(272.1);
  return [
    { label: "pull latest", before: 87, after: 3.5, beforeLabel: "87 s", afterLabel: "3.5 s", factor: "×25", focus: true, collapseAt: r(270.9) },
    { label: "checkout", before: 15, after: 1.1, beforeLabel: "15 s", afterLabel: "1.1 s", factor: "×14", collapseAt: rest },
    { label: "rebase", before: 13, after: 2.7, beforeLabel: "13 s", afterLabel: "2.7 s", factor: "×4.8", collapseAt: rest + 4 },
    { label: "status", before: 3.9, after: 0.019, beforeLabel: "3.9 s", afterLabel: "19 ms", factor: "×207", focus: true, collapseAt: r(274.8) },
    { label: "commit", before: 1.4, after: 1.1, beforeLabel: "1.4 s", afterLabel: "1.1 s", factor: "×1.3", collapseAt: rest + 8 },
    { label: "diff", before: 0.407, after: 0.067, beforeLabel: "407 ms", afterLabel: "67 ms", factor: "×6.1", collapseAt: rest + 12 },
  ].map((row, i) => ({ ...row, at: base + i * 3 }));
};

export const DevBench: SceneComponent = ({ start }) => {
  const r = rel(start);
  const frame = useCurrentFrame();
  return (
    <AbsoluteFill style={{ justifyContent: "center", alignItems: "center" }}>
      <SpeedupBars
        rows={devRows(r)}
        title="Developer machines"
        beforeName="git"
        afterName="scn"
        beforeColor={GIT}
        width={1640}
        rowHeight={98}
        delay={r(267.1)}
        style={{ marginTop: 50 }}
      />
      <SourceLine opacity={ramp(frame, r(267.5))}>{SOURCE}</SourceLine>
    </AbsoluteFill>
  );
};

export const AgentBench: SceneComponent = ({ start }) => {
  const r = rel(start);
  const frame = useCurrentFrame();
  const base = r(276.6);
  const rest = r(280.2);
  const rows: SpeedupRow[] = [
    { label: "new worktree", before: 426, after: 5.1, beforeLabel: "7.1 min", afterLabel: "5.1 s", factor: "×84", focus: true, collapseAt: r(279.3) },
    { label: "pull latest", before: 180, after: 9, beforeLabel: "3.0 min", afterLabel: "9.0 s", factor: "×20", collapseAt: rest },
    { label: "commit", before: 18, after: 0.761, beforeLabel: "18 s", afterLabel: "761 ms", factor: "×24", collapseAt: rest + 4 },
    { label: "status", before: 4.3, after: 0.2, beforeLabel: "4.3 s", afterLabel: "<0.2 s", factor: "×20+", collapseAt: rest + 8 },
  ].map((row, i) => ({ ...row, at: base + i * 3 }));

  return (
    <AbsoluteFill style={{ justifyContent: "center", alignItems: "center" }}>
      <div style={{ display: "flex", flexDirection: "column", gap: 40, marginTop: 40 }}>
        <SpeedupBars rows={rows} title="Agent environments" beforeName="git" afterName="scn" beforeColor={GIT} width={1640} rowHeight={88} delay={r(276.5)} />
        <div style={{ position: "relative" }}>
          <SpeedupBars
            rows={[
              {
                label: "per change",
                sub: "total source control time",
                before: 34,
                after: 3.7,
                beforeLabel: "34 min",
                afterLabel: "3.7 min",
                factor: "×9.2",
                focus: true,
                at: r(281.0),
                collapseAt: r(283.3),
              },
            ]}
            beforeColor={GIT}
            legend={false}
            width={1640}
            rowHeight={110}
            delay={r(281.0)}
          />
        </div>
        <div style={{ display: "flex", justifyContent: "flex-end", opacity: ramp(frame, r(284.3)) }}>
          <div
            style={{
              padding: "12px 28px",
              borderRadius: 999,
              border: `2px solid ${C.neon}`,
              background: `${C.neon}14`,
              fontFamily: F.bold,
              fontSize: 32,
              color: C.white,
            }}
          >
            ≈11,000 agent hours a day
          </div>
        </div>
      </div>
      <SourceLine opacity={ramp(frame, r(276.8))}>{SOURCE}</SourceLine>
    </AbsoluteFill>
  );
};

export const CiBench: SceneComponent = ({ start }) => {
  const r = rel(start);
  const frame = useCurrentFrame();
  const slice = ramp(frame, r(295.8), 24, EASE_IO);
  const R = 120;
  const circ = 2 * Math.PI * R;

  return (
    <AbsoluteFill style={{ justifyContent: "center", alignItems: "center" }}>
      <div style={{ display: "flex", flexDirection: "column", gap: 70, marginTop: 50 }}>
        <SpeedupBars
          rows={[
            { label: "checkout", sub: "in a CI job", before: 31, after: 3.5, beforeLabel: "31 s", afterLabel: "3.5 s", factor: "×8.8", focus: true, at: r(285.9), collapseAt: r(288.3) },
            { label: "checkout", sub: "at start of a compute job", before: 175, after: 22, beforeLabel: "175 s", afterLabel: "22 s", factor: "×8.0", at: r(286.1), collapseAt: r(289.2) },
          ]}
          title="CI and compute jobs"
          beforeName="git"
          afterName="scn"
          beforeColor={GIT}
          width={1640}
          rowHeight={104}
          labelWidth={420}
          delay={r(285.8)}
        />
        <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", padding: "0 40px" }}>
          <div style={{ opacity: ramp(frame, r(290.5)) }}>
            <div
              style={{
                fontFamily: F.bold,
                fontSize: 130,
                lineHeight: 1,
                color: C.neon,
                textShadow: textGlow(C.neon, 0.9),
                fontVariantNumeric: "tabular-nums",
              }}
            >
              ≈<CountUp to={195000} delay={r(290.6)} duration={off(2.2)} group />
            </div>
            <div style={{ fontFamily: F.mono, fontSize: 30, color: C.white, marginTop: 14 }}>machine hours a day · CI checkouts</div>
            <div style={{ fontFamily: F.mono, fontSize: 24, color: C.gray, marginTop: 8, opacity: ramp(frame, r(292.6)) }}>
              + ≈85,000 in compute jobs
            </div>
          </div>
          <div style={{ display: "flex", alignItems: "center", gap: 40, opacity: ramp(frame, r(295.4)) }}>
            <svg width={2 * R + 40} height={2 * R + 40}>
              <g transform={`rotate(-90 ${R + 20} ${R + 20})`}>
                <circle cx={R + 20} cy={R + 20} r={R} fill="none" stroke={GIT} strokeWidth={34} />
                <circle
                  cx={R + 20}
                  cy={R + 20}
                  r={R}
                  fill="none"
                  stroke={C.neon}
                  strokeWidth={34}
                  strokeDasharray={`${circ * 0.25 * slice} ${circ}`}
                  style={{ filter: `drop-shadow(0 0 10px ${C.neon})` }}
                />
              </g>
              <text x={R + 20} y={R + 34} textAnchor="middle" fontFamily={F.bold} fontSize={52} fill={C.white}>
                {Math.round(25 * slice)}%
              </text>
            </svg>
            <div>
              <div style={{ display: "flex", alignItems: "center", gap: 12 }}>
                <Icon name="cpu" size={46} color={C.neon} />
                <span style={{ fontFamily: F.bold, fontSize: 36, color: C.white }}>CI CPU</span>
              </div>
              <div style={{ fontFamily: F.mono, fontSize: 26, color: C.neon, marginTop: 8 }}>handed back</div>
            </div>
          </div>
        </div>
      </div>
      <SourceLine opacity={ramp(frame, r(286.0))}>Anthropic engineering blog</SourceLine>
    </AbsoluteFill>
  );
};
