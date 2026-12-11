import type { ReactNode } from "react";

/**
 * Original felt-tip doodles, drawn as inline SVG.
 * Every outline is drawn twice (like a child going over a line again), fills are streaky
 * marker hatching that never quite stays inside the lines, and a wobble filter makes the
 * strokes uneven. Colours come from the --ink-* tokens in styles.css.
 */
type Ink = "blue" | "green" | "red" | "yellow" | "orange" | "black" | "skin" | "gold";
const INKS: Ink[] = ["blue", "green", "red", "yellow", "orange", "black", "skin", "gold"];
const ink = (c: Ink) => `var(--ink-${c})`;
const hatch = (c: Ink) => `url(#sb-hatch-${c})`;

/** Shared filter + marker patterns. Render once per storybook. */
export function DoodleDefs() {
  return (
    <svg aria-hidden="true" focusable="false" width="0" height="0" style={{ position: "absolute" }}>
      <defs>
        <filter id="sb-wobble" x="-5%" y="-5%" width="110%" height="110%" colorInterpolationFilters="sRGB">
          <feTurbulence type="fractalNoise" baseFrequency="0.03" numOctaves="2" seed="7" result="n" />
          <feDisplacementMap in="SourceGraphic" in2="n" scale="5" xChannelSelector="R" yChannelSelector="G" />
        </filter>
        {INKS.map((c) => (
          <pattern
            key={c}
            id={`sb-hatch-${c}`}
            width="6"
            height="6"
            patternUnits="userSpaceOnUse"
            patternTransform="rotate(-38)"
          >
            <rect width="6" height="6" fill={ink(c)} opacity="0.5" />
            <line x1="0" y1="3" x2="6" y2="3" stroke={ink(c)} strokeWidth="4" />
          </pattern>
        ))}
      </defs>
    </svg>
  );
}

function Doodle({ viewBox, label, children }: { viewBox: string; label: string; children: ReactNode }) {
  return (
    <svg className="sb-doodle" viewBox={viewBox} role="img" aria-label={label} preserveAspectRatio="xMidYMid meet">
      <g filter="url(#sb-wobble)" fill="none" strokeLinecap="round" strokeLinejoin="round">
        {children}
      </g>
    </svg>
  );
}

/** A marker line, gone over twice. */
function Pen({ d, c = "blue", w = 3 }: { d: string; c?: Ink; w?: number }) {
  return (
    <>
      <path d={d} stroke={ink(c)} strokeWidth={w} />
      <path d={d} stroke={ink(c)} strokeWidth={w * 0.5} opacity="0.55" transform="translate(1 -0.8) rotate(0.5)" />
    </>
  );
}

/** Streaky marker colouring, nudged so it spills over the outline. */
function Fill({ d, c, flat = false }: { d: string; c: Ink; flat?: boolean }) {
  return <path d={d} fill={flat ? ink(c) : hatch(c)} stroke="none" opacity="0.92" transform="translate(1.6 1.3)" />;
}

function Shape({ d, c, line = c, w = 3, flat = false }: { d: string; c: Ink; line?: Ink; w?: number; flat?: boolean }) {
  return (
    <>
      <Fill d={d} c={c} flat={flat} />
      <Pen d={d} c={line} w={w} />
    </>
  );
}

function Dot({ x, y, r = 2, c = "black" }: { x: number; y: number; r?: number; c?: Ink }) {
  return <circle cx={x} cy={y} r={r} fill={ink(c)} />;
}

const HEART = "M0 7 C-15 -4 -8 -15 0 -6 C8 -15 15 -4 0 7 Z";
function Heart({ x, y, s = 1, r = 0, c = "red" }: { x: number; y: number; s?: number; r?: number; c?: Ink }) {
  return (
    <g transform={`translate(${x} ${y}) rotate(${r}) scale(${s})`}>
      <Shape d={HEART} c={c} w={2.4 / s} />
    </g>
  );
}

const STAR = "M0 -10 L3 -3 L10 -3 L4.5 2 L6.5 9.5 L0 5 L-6.5 9.5 L-4.5 2 L-10 -3 L-3 -3 Z";
function Star({ x, y, s = 1, r = 0 }: { x: number; y: number; s?: number; r?: number }) {
  return (
    <g transform={`translate(${x} ${y}) rotate(${r}) scale(${s})`}>
      <Shape d={STAR} c="yellow" line="orange" w={2 / s} />
    </g>
  );
}

const PETALS: [number, number][] = [
  [0, -7],
  [6.7, -2.2],
  [4.1, 5.7],
  [-4.1, 5.7],
  [-6.7, -2.2],
];
function Flower({ x, y, c, s = 1 }: { x: number; y: number; c: Ink; s?: number }) {
  return (
    <g transform={`translate(${x} ${y}) scale(${s})`}>
      <Pen d="M0 7 Q4 20 0 34" c="green" w={2.6} />
      <Shape d="M1 24 Q12 14 15 25 Q7 29 1 24 Z" c="green" w={1.8} />
      {PETALS.map(([px, py]) => (
        <circle key={`${px}${py}`} cx={px} cy={py} r="5" fill={hatch(c)} stroke={ink(c)} strokeWidth="1.6" />
      ))}
      <circle r="4" fill={ink("yellow")} stroke={ink("orange")} strokeWidth="1.4" />
    </g>
  );
}

function Grass({ d }: { d: string }) {
  return <Pen d={d} c="green" w={2.4} />;
}

function Burst({ x, y, r, c }: { x: number; y: number; r: number; c: Ink }) {
  const rays = Array.from({ length: 11 }, (_, i) => {
    const a = (i / 11) * Math.PI * 2 + 0.3;
    const inner = r * (i % 2 ? 0.38 : 0.28);
    const outer = r * (i % 2 ? 0.86 : 1);
    const p = (v: number) => v.toFixed(1);
    return `M${p(Math.cos(a) * inner)} ${p(Math.sin(a) * inner)} L${p(Math.cos(a) * outer)} ${p(Math.sin(a) * outer)}`;
  }).join(" ");
  return (
    <g transform={`translate(${x} ${y})`}>
      <Pen d={rays} c={c} w={2.6} />
      <Dot x={0} y={0} r={2.6} c={c} />
    </g>
  );
}

/* ---------- the two little heroes ---------- */

/** Princess: origin is the ground between her feet. `children` = her arms. */
function Princess({ children }: { children?: ReactNode }) {
  return (
    <>
      <Fill
        d="M-21 -146 Q-27 -178 0 -176 Q27 -178 22 -146 Q29 -114 21 -90 L13 -126 Q16 -142 13 -154 Q0 -162 -13 -154 Q-16 -140 -13 -124 L-21 -90 Q-29 -116 -21 -146 Z"
        c="orange"
      />
      <circle cx="0" cy="-146" r="19" fill={ink("skin")} />
      <Pen d="M-19 -146 A19 19 0 1 0 19 -146 A19 19 0 1 0 -19 -146" c="black" w={2.2} />
      <Pen
        d="M-20 -150 Q-26 -178 0 -177 Q26 -178 21 -150 Q29 -116 21 -90 M-20 -150 Q-29 -118 -21 -90 M-13 -158 Q0 -166 13 -158"
        c="orange"
        w={3}
      />
      <Shape d="M-15 -170 L-18 -190 L-8 -179 L0 -194 L8 -179 L18 -190 L15 -170 Z" c="yellow" line="orange" w={2.2} />
      <Dot x={-7} y={-148} />
      <Dot x={7} y={-148} />
      <circle cx="-11" cy="-141" r="3.4" fill={ink("red")} opacity="0.35" />
      <circle cx="11" cy="-141" r="3.4" fill={ink("red")} opacity="0.35" />
      <Pen d="M-8 -139 Q0 -130 8 -139" c="red" w={2.2} />
      <Shape d="M-8 -125 L8 -125 L36 -16 Q0 -7 -34 -16 Z" c="green" w={3} />
      <Pen d="M-14 -96 Q0 -90 15 -96" c="yellow" w={3} />
      <Pen d="M-13 -13 V-1 H-22 M13 -13 V-1 H22" c="black" w={3} />
      {children}
    </>
  );
}

/** Knight: origin is the ground between his feet. `children` = his arms and anything he carries. */
function Knight({ legs = "M-9 -68 L-11 -2 H-21 M9 -68 L11 -2 H21", children }: { legs?: string; children?: ReactNode }) {
  return (
    <>
      <Pen d={legs} c="blue" w={3.6} />
      <Shape d="M-16 -128 L16 -128 L20 -68 L-20 -68 Z" c="blue" w={3} />
      <g transform="translate(0 -100) scale(0.8)">
        <path d={HEART} fill={ink("red")} stroke={ink("red")} strokeWidth="2" />
      </g>
      <circle cx="0" cy="-150" r="18" fill={ink("skin")} />
      <Pen d="M-18 -150 A18 18 0 1 0 18 -150 A18 18 0 1 0 -18 -150" c="black" w={2.2} />
      <Shape d="M-20 -154 Q-20 -176 0 -176 Q20 -176 20 -154 Z" c="blue" w={2.6} />
      <Pen d="M-21 -154 H21" c="blue" w={3.4} />
      <Pen d="M0 -176 Q-6 -196 9 -200 Q22 -199 17 -187" c="red" w={4} />
      <Dot x={-6} y={-147} />
      <Dot x={7} y={-147} />
      <Pen d="M-7 -140 Q0 -132 8 -140" c="red" w={2.2} />
      {children}
    </>
  );
}

/* ---------- page drawings ---------- */

export function CoverCrest() {
  return (
    <Doodle viewBox="0 0 200 170" label="A hand-drawn crown above a heart">
      <Shape d="M52 72 L42 24 L72 50 L100 14 L128 50 L158 24 L148 72 Z" c="gold" w={3.4} />
      <Pen d="M52 72 Q100 84 148 72 L148 86 Q100 98 52 86 Z" c="gold" w={3.2} />
      <Dot x={42} y={22} r={4} c="gold" />
      <Dot x={100} y={12} r={4.4} c="red" />
      <Dot x={158} y={22} r={4} c="gold" />
      <Dot x={76} y={82} r={2.6} c="red" />
      <Dot x={100} y={86} r={2.6} c="red" />
      <Dot x={124} y={82} r={2.6} c="red" />
      <Heart x={100} y={134} s={2.5} />
      <Pen d="M30 132 l10 -4 M34 146 l9 2 M170 132 l-10 -4 M166 146 l-9 2" c="gold" w={2.4} />
    </Doodle>
  );
}

export function CastleDoodle() {
  return (
    <Doodle viewBox="0 -66 320 316" label="A child's drawing of a castle on a green hill, with a sun, a cloud and flowers">
      {/* sun */}
      <g transform="translate(4 -52)">
        <Shape d="M32 44 A20 20 0 1 0 72 44 A20 20 0 1 0 32 44" c="yellow" line="orange" w={2.6} />
        <Pen d="M52 14 V4 M24 22 L16 14 M80 22 L88 14 M16 46 H6 M88 46 H98 M26 70 L18 78 M78 70 L86 78 M52 76 V86" c="orange" w={2.6} />
        <Pen d="M45 40 v3 M59 40 v3 M44 50 Q52 57 60 50" c="orange" w={2} />
      </g>
      {/* clouds + birds */}
      <Pen d="M226 14 q-16 -2 -11 -15 q5 -12 19 -7 q7 -15 24 -8 q15 -8 23 7 q17 0 13 15 q-3 9 -15 9 z" c="blue" w={2.6} />
      <Pen d="M22 76 q-11 -1 -8 -10 q3 -8 13 -5 q5 -10 16 -5 q11 -5 16 5 q11 0 9 10 q-2 6 -10 6 z" c="blue" w={2.2} />
      <Pen d="M118 -24 q6 -8 12 0 q6 -8 12 0 M160 -44 q5 -6 9 0 q5 -6 9 0 M196 -30 q4 -5 8 0 q4 -5 8 0" c="black" w={2} />
      {/* hill */}
      <Fill d="M4 224 Q84 168 162 188 T316 214 L316 247 L4 247 Z" c="green" />
      <Pen d="M4 224 Q84 168 162 188 T316 214" c="green" w={3.4} />
      {/* path */}
      <Shape d="M148 198 Q138 222 104 246 L170 246 Q182 220 174 198 Z" c="yellow" line="orange" w={2.2} />
      {/* towers and walls */}
      <Pen d="M83 198 L85 88 L113 87 L112 112 M207 112 L208 86 L237 87 L238 198" c="blue" w={3.2} />
      <Pen d="M112 198 L113 113 L207 112 L208 198 Z" c="blue" w={3.2} />
      <Pen d="M113 113 V101 H127 V113 M139 113 V101 H153 V113 M167 112 V100 H181 V112 M193 112 V100 H207 V112" c="blue" w={3} />
      <Pen d="M145 101 L146 58 L176 58 L176 100" c="blue" w={3.2} />
      {/* roofs */}
      <Shape d="M76 88 L98 46 L120 88 Z" c="red" w={3} />
      <Shape d="M201 87 L223 44 L245 87 Z" c="red" w={3} />
      <Shape d="M138 59 L161 20 L184 59 Z" c="red" w={3} />
      {/* flags */}
      <Pen d="M161 20 V2 M98 46 V30 M223 44 V28" c="black" w={2.2} />
      <Shape d="M161 3 L179 9 L161 15 Z" c="yellow" line="orange" w={2} />
      <Shape d="M98 31 L112 36 L98 41 Z" c="blue" w={2} />
      <Shape d="M223 29 L237 34 L223 39 Z" c="green" w={2} />
      {/* door, windows */}
      <Shape d="M146 198 V170 Q160 150 175 170 V198 Z" c="orange" line="red" w={3} />
      <Dot x={168} y={182} r={2.2} />
      <Pen d="M92 128 v-10 q5 -9 10 0 v10 z M218 128 v-10 q5 -9 10 0 v10 z M155 84 v-9 q5 -8 10 0 v9 z" c="blue" w={2.4} />
      <Heart x={128} y={150} s={0.8} />
      <Heart x={192} y={150} s={0.8} />
      {/* hearts drifting out of the tower */}
      <Heart x={196} y={30} s={0.7} r={14} />
      <Heart x={258} y={104} s={0.55} r={-12} />
      <Heart x={284} y={62} s={0.8} r={10} />
      <Heart x={92} y={-12} s={0.6} r={-14} />
      {/* flowers */}
      <Flower x={26} y={196} c="red" />
      <Flower x={58} y={210} c="blue" s={0.85} />
      <Flower x={262} y={200} c="yellow" s={0.9} />
      <Flower x={294} y={188} c="red" s={1.05} />
      <Flower x={226} y={214} c="blue" s={0.75} />
      <Grass d="M40 240 l-3 -9 m6 9 l1 -11 m5 11 l4 -9 M276 242 l-3 -9 m6 9 l1 -11 m5 11 l4 -9" />
    </Doodle>
  );
}

export function CoupleDoodle() {
  return (
    <Doodle viewBox="0 -58 320 320" label="A child's drawing of a princess with a crown and a knight holding hands under a big red heart">
      {/* rainbow */}
      <Pen d="M34 84 Q160 -150 286 84" c="red" w={5} />
      <Pen d="M46 86 Q160 -128 274 86" c="yellow" w={5} />
      <Pen d="M58 88 Q160 -106 262 88" c="green" w={5} />
      <Pen d="M70 90 Q160 -84 250 90" c="blue" w={5} />
      <Heart x={160} y={40} s={2.3} />
      <Heart x={128} y={22} s={0.6} r={-18} />
      <Heart x={196} y={18} s={0.7} r={16} />
      <Fill d="M14 240 Q90 226 160 236 T306 234 L306 258 L14 258 Z" c="green" />
      <Pen d="M14 240 Q90 226 160 236 T306 234" c="green" w={3.2} />
      <g transform="translate(110 238)">
        <Princess>
          <Pen d="M9 -113 L49 -88" c="black" w={3} />
          <Pen d="M-9 -113 L-38 -138" c="black" w={3} />
          <Dot x={-39} y={-139} r={3.4} c="skin" />
        </Princess>
      </g>
      <g transform="translate(208 238)">
        <Knight>
          <Pen d="M-16 -118 L-49 -88" c="blue" w={3.4} />
          <Pen d="M16 -118 L40 -134" c="blue" w={3.4} />
          <Pen d="M39 -126 L56 -192" c="black" w={3} />
          <Pen d="M34 -146 L54 -150" c="yellow" w={4} />
        </Knight>
      </g>
      <circle cx="159" cy="150" r="5" fill={ink("skin")} stroke={ink("black")} strokeWidth="1.8" />
      <Heart x={159} y={128} s={0.6} />
      <Flower x={34} y={206} c="yellow" />
      <Flower x={284} y={204} c="red" s={0.95} />
      <Flower x={258} y={216} c="blue" s={0.7} />
      <Star x={26} y={-30} s={0.9} r={10} />
      <Star x={296} y={-36} s={0.8} r={-14} />
      <Star x={22} y={130} s={0.7} r={16} />
      <Star x={300} y={134} s={0.75} r={-8} />
      <Grass d="M60 240 l-3 -10 m6 10 l1 -12 m5 12 l4 -10 M158 240 l-2 -9 m6 9 l2 -10" />
    </Doodle>
  );
}

type Hat = "cone" | "cap" | "hair" | "crown" | "none";
function Villager({
  x,
  y = 214,
  s = 1,
  c,
  dress = false,
  hat = "none",
  hatInk = "red",
  children,
}: {
  x: number;
  y?: number;
  s?: number;
  c: Ink;
  dress?: boolean;
  hat?: Hat;
  hatInk?: Ink;
  children?: ReactNode;
}) {
  return (
    <g transform={`translate(${x} ${y}) scale(${s})`}>
      {dress ? (
        <>
          <Shape d="M0 -52 L-14 -17 H14 Z" c={c} w={2.6} />
          <Pen d="M-5 -17 V0 M5 -17 V0" c="black" w={2.4} />
        </>
      ) : (
        <Pen d="M0 -52 V-22 L-9 0 M0 -22 L9 0" c={c} w={3} />
      )}
      <Pen d="M0 -44 L-16 -66 M0 -44 L16 -67" c={c} w={3} />
      <circle cx="0" cy="-62" r="10" fill={ink("skin")} stroke={ink("black")} strokeWidth="2" />
      <Dot x={-3.6} y={-64} r={1.5} />
      <Dot x={3.6} y={-64} r={1.5} />
      <Pen d="M-4.5 -59 Q0 -53 4.5 -59" c="red" w={1.8} />
      {hat === "cone" && <Shape d="M-9 -70 L1 -94 L9 -70 Z" c={hatInk} w={2.2} />}
      {hat === "cap" && <Shape d="M-11 -68 Q0 -86 11 -68 Z" c={hatInk} w={2.2} />}
      {hat === "crown" && <Shape d="M-8 -70 L-10 -82 L-4 -76 L0 -84 L4 -76 L10 -82 L8 -70 Z" c="yellow" line="orange" w={1.8} />}
      {hat === "hair" && <Pen d="M-10 -64 Q-11 -78 -2 -74 Q4 -80 10 -66 M-6 -73 l-3 -6 M2 -75 l1 -7" c={hatInk} w={2.4} />}
      {children}
    </g>
  );
}

const BUNTING: [number, number, Ink][] = [
  [38, 36, "red"],
  [74, 43, "yellow"],
  [110, 48, "blue"],
  [146, 50, "green"],
  [182, 50, "red"],
  [218, 47, "yellow"],
  [254, 41, "blue"],
  [288, 33, "green"],
];

export function VillagersDoodle() {
  return (
    <Doodle viewBox="0 -78 320 328" label="A child's drawing of a row of tiny villagers cheering under colourful bunting">
      {/* balloons */}
      <Pen d="M66 -8 Q60 14 72 40 M160 -24 Q168 10 158 48 M252 -12 Q260 12 250 40" c="black" w={1.8} />
      <Shape d="M44 -34 A22 26 0 1 0 88 -34 A22 26 0 1 0 44 -34" c="red" w={2.6} />
      <Shape d="M136 -50 A24 27 0 1 0 184 -50 A24 27 0 1 0 136 -50" c="yellow" line="orange" w={2.6} />
      <Shape d="M230 -38 A22 26 0 1 0 274 -38 A22 26 0 1 0 230 -38" c="blue" w={2.6} />
      <Heart x={160} y={-50} s={0.9} />
      <Star x={110} y={-56} s={0.7} r={12} />
      <Star x={206} y={-60} s={0.7} r={-10} />
      <Pen d="M8 26 Q160 76 312 24" c="black" w={2} />
      {BUNTING.map(([x, y, c]) => (
        <Shape key={x} d={`M${x - 10} ${y} L${x + 10} ${y + 1} L${x + 1} ${y + 21} Z`} c={c} w={2} />
      ))}
      <Fill d="M6 216 Q80 206 160 214 T314 210 L314 246 L6 246 Z" c="green" />
      <Pen d="M6 216 Q80 206 160 214 T314 210" c="green" w={3.2} />
      <Villager x={36} c="blue" hat="cone" hatInk="red" s={1.05}>
        <Pen d="M-16 -66 V-98" c="black" w={2} />
        <Shape d="M-16 -98 L-36 -92 L-16 -85 Z" c="red" w={2} />
      </Villager>
      <Villager x={78} c="red" dress hat="hair" hatInk="orange" s={0.95} y={218} />
      <Villager x={114} c="green" hat="cap" hatInk="blue" s={1.15} y={220} />
      <Villager x={148} c="yellow" dress hat="hair" hatInk="black" s={0.62} y={222} />
      <Villager x={184} c="blue" dress hat="crown" s={1.05} y={220} />
      <Villager x={222} c="red" hat="hair" hatInk="black" s={1.2} y={218} />
      <Villager x={258} c="green" dress hat="cone" hatInk="yellow" s={0.9} y={216} />
      <Villager x={292} c="orange" hat="cap" hatInk="green" s={0.72} y={216} />
      {/* confetti, hearts and "hooray" lines */}
      <Heart x={60} y={98} s={0.7} r={-12} />
      <Heart x={166} y={92} s={0.9} />
      <Heart x={270} y={100} s={0.65} r={14} />
      <Star x={112} y={96} s={0.75} r={8} />
      <Star x={222} y={90} s={0.8} r={-10} />
      <Pen d="M20 110 l5 6 M300 96 l-6 5 M136 76 l2 7 M196 72 l-3 7 M88 80 l4 5 M244 74 l-4 6" c="blue" w={2.4} />
      <Pen d="M44 122 l6 -2 M290 124 l-7 -1 M150 112 l5 3" c="red" w={2.4} />
      <Flower x={18} y={206} c="yellow" s={0.7} />
      <Flower x={306} y={200} c="red" s={0.7} />
    </Doodle>
  );
}

export function SignpostDoodle() {
  return (
    <Doodle viewBox="0 -64 320 184" label="A child's drawing of a signpost and a dotted path leading to a tiny castle">
      <Shape d="M130 -30 A17 17 0 1 0 164 -30 A17 17 0 1 0 130 -30" c="yellow" line="orange" w={2.4} />
      <Pen d="M147 -54 V-62 M124 -46 L118 -52 M170 -46 L176 -52 M122 -28 H114 M172 -28 H180 M128 -10 L122 -4 M166 -10 L172 -4" c="orange" w={2.4} />
      <Pen d="M226 -18 q-13 -1 -9 -12 q4 -9 15 -5 q6 -12 19 -6 q12 -6 18 6 q13 0 10 12 q-2 7 -12 7 z" c="blue" w={2.2} />
      <Pen d="M40 -30 q5 -7 10 0 q5 -7 10 0 M76 -48 q4 -5 8 0 q4 -5 8 0" c="black" w={2} />
      <Heart x={150} y={44} s={0.6} r={-10} />
      <Heart x={222} y={56} s={0.55} r={12} />
      <Pen d="M54 112 V30" c="black" w={3.4} />
      <Shape d="M30 34 H78 L92 47 L78 60 H30 Z" c="yellow" line="red" w={2.6} />
      <Heart x={54} y={48} s={0.7} />
      <path d="M98 100 Q140 56 186 86 T262 74" stroke={ink("black")} strokeWidth="2.6" strokeDasharray="2 9" />
      <Pen d="M250 100 V62 H290 V100 Z M244 62 V46 H258 V62 M282 62 V46 H296 V62" c="blue" w={2.6} />
      <Shape d="M240 46 L251 28 L262 46 Z" c="red" w={2.2} />
      <Shape d="M278 46 L289 28 L300 46 Z" c="red" w={2.2} />
      <Shape d="M264 100 V84 Q270 76 276 84 V100 Z" c="orange" line="red" w={2.2} />
      <Pen d="M10 108 Q160 98 312 106" c="green" w={3} />
      <Flower x={128} y={78} c="red" s={0.7} />
      <Flower x={206} y={80} c="blue" s={0.65} />
      <Flower x={16} y={80} c="yellow" s={0.7} />
    </Doodle>
  );
}

export function DancingDoodle() {
  return (
    <Doodle viewBox="0 -52 320 314" label="A child's drawing of the princess and the knight dancing under a moon, stars and hearts">
      <g transform="translate(0 -52)">
        <Shape d="M262 24 A24 24 0 1 0 290 58 A19 19 0 1 1 262 24 Z" c="yellow" line="orange" w={2.4} />
      </g>
      <Star x={150} y={-30} s={1} r={-6} />
      <Star x={56} y={-22} s={0.8} r={12} />
      <Star x={206} y={-18} s={0.6} r={20} />
      <Heart x={108} y={-8} s={0.7} r={-12} />
      <Star x={268} y={52} s={0.7} r={8} />
      <Star x={36} y={40} s={1.2} r={8} />
      <Star x={92} y={22} s={0.8} r={-12} />
      <Star x={214} y={30} s={0.9} r={14} />
      <Star x={296} y={112} s={0.8} r={-8} />
      <Star x={22} y={118} s={0.7} r={18} />
      <Heart x={160} y={34} s={1.5} />
      <Heart x={62} y={84} s={0.8} r={-16} />
      <Heart x={258} y={92} s={0.7} r={14} />
      {/* music notes */}
      <Pen d="M30 176 V150 L44 146 V171" c="blue" w={2.6} />
      <ellipse cx="25" cy="177" rx="5.5" ry="4" fill={ink("blue")} />
      <ellipse cx="39" cy="172" rx="5.5" ry="4" fill={ink("blue")} />
      <Pen d="M292 168 V144" c="blue" w={2.6} />
      <ellipse cx="287" cy="169" rx="5.5" ry="4" fill={ink("blue")} />
      <Pen d="M292 144 q9 3 8 12" c="blue" w={2.4} />
      <Fill d="M10 242 Q90 232 160 240 T310 236 L310 259 L10 259 Z" c="green" />
      <Pen d="M10 242 Q90 232 160 240 T310 236" c="green" w={3.2} />
      <g transform="translate(120 240) rotate(5)">
        <Princess>
          <Pen d="M9 -113 L31 -91" c="black" w={3} />
          <Pen d="M-9 -113 L-34 -146" c="black" w={3} />
          <Dot x={-35} y={-147} r={3.4} c="skin" />
        </Princess>
      </g>
      <g transform="translate(202 240) rotate(-5)">
        <Knight legs="M-9 -68 L-12 -2 H-22 M9 -68 L34 -22 L44 -28">
          <Pen d="M-16 -118 L-34 -91" c="blue" w={3.4} />
          <Pen d="M16 -118 L38 -150" c="blue" w={3.4} />
          <Dot x={39} y={-151} r={3.4} c="skin" />
        </Knight>
      </g>
      <circle cx="159" cy="151" r="5" fill={ink("skin")} stroke={ink("black")} strokeWidth="1.8" />
      {/* swooshes */}
      <Pen d="M62 214 q-10 -10 -4 -24 M72 228 q-16 -4 -20 -18 M256 214 q12 -8 8 -24 M262 230 q14 -6 16 -18" c="red" w={2.4} />
      <Flower x={300} y={206} c="red" s={0.75} />
      <Flower x={14} y={208} c="yellow" s={0.75} />
    </Doodle>
  );
}

export function TheEndDoodle() {
  return (
    <Doodle viewBox="0 0 320 220" label="A child's drawing of a big crowned heart with fireworks and stars">
      <Burst x={58} y={62} r={40} c="blue" />
      <Burst x={266} y={56} r={44} c="green" />
      <Burst x={282} y={164} r={30} c="orange" />
      <Burst x={38} y={166} r={28} c="red" />
      <g transform="translate(160 132) scale(5)">
        <Shape d={HEART} c="red" w={0.7} />
      </g>
      <Shape d="M136 66 L130 40 L146 54 L160 32 L174 54 L190 40 L184 66 Z" c="yellow" line="orange" w={2.6} />
      <Pen d="M118 196 Q160 206 202 196" c="blue" w={2.6} />
      <Star x={108} y={30} s={0.9} r={10} />
      <Star x={214} y={196} s={0.8} r={-12} />
      <Star x={96} y={196} s={0.7} r={16} />
      <Star x={210} y={22} s={0.7} r={-6} />
    </Doodle>
  );
}

/* ---------- tiny hand-drawn marks for the details list and the controls ---------- */

export type DetailMark = "date" | "time" | "venue" | "address";
export function DetailDoodle({ kind }: { kind: DetailMark }) {
  return (
    <svg className="sb-mark" viewBox="0 0 32 32" aria-hidden="true" focusable="false">
      <g filter="url(#sb-wobble)" fill="none" strokeLinecap="round" strokeLinejoin="round">
        {kind === "date" && (
          <>
            <Pen d="M5 9 H27 V27 H5 Z M5 14 H27 M11 5 V11 M21 5 V11" c="red" w={2.2} />
            <g transform="translate(16 21) scale(0.5)">
              <path d={HEART} fill={ink("red")} />
            </g>
          </>
        )}
        {kind === "time" && (
          <>
            <Shape d="M5 16 A11 11 0 1 0 27 16 A11 11 0 1 0 5 16" c="yellow" line="orange" w={2.2} />
            <Pen d="M16 9 V16 L21 19" c="black" w={2.2} />
          </>
        )}
        {kind === "venue" && (
          <>
            <Pen d="M8 28 V13 H24 V28 Z M8 13 V9 H12 V13 M14 13 V9 H18 V13 M20 13 V9 H24 V13" c="blue" w={2.2} />
            <Shape d="M13 28 V22 Q16 18 19 22 V28 Z" c="orange" line="red" w={1.8} />
          </>
        )}
        {kind === "address" && (
          <>
            <Shape d="M16 29 Q6 17 6 12 A10 10 0 1 1 26 12 Q26 17 16 29 Z" c="green" w={2.2} />
            <circle cx="16" cy="12" r="3.4" fill="var(--paper)" stroke={ink("green")} strokeWidth="1.6" />
          </>
        )}
      </g>
    </svg>
  );
}

export function ArrowDoodle({ flip = false }: { flip?: boolean }) {
  return (
    <svg viewBox="0 0 32 32" width="26" height="26" aria-hidden="true" focusable="false" style={flip ? { transform: "scaleX(-1)" } : undefined}>
      <g fill="none" stroke="currentColor" strokeWidth="2.6" strokeLinecap="round" strokeLinejoin="round">
        <path d="M5 16.5 Q14 14.5 26 16" />
        <path d="M18 8.5 Q22 13 26.5 16 Q21.5 19 18.5 24" />
      </g>
    </svg>
  );
}

export function NoteDoodle({ off }: { off: boolean }) {
  return (
    <svg viewBox="0 0 32 32" width="26" height="26" aria-hidden="true" focusable="false">
      <g fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round">
        <path d="M12 23 V8 L24 5.5 V20" />
        <ellipse cx="8.8" cy="23.2" rx="3.6" ry="2.8" fill="currentColor" />
        <ellipse cx="20.8" cy="20.4" rx="3.6" ry="2.8" fill="currentColor" />
        {off && <path d="M5 5.5 L27 27.5" strokeWidth="2.8" />}
      </g>
    </svg>
  );
}
