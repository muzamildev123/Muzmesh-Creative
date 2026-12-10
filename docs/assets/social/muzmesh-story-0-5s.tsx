// Storyboard shot 2 (2-5 s): the square moves left, the wordmark draws as outlines, the camera dives into the
// first "m" while its pointed arches are pulled smooth by their handles, then pulls out. Draft.
import React from 'react';
import { AbsoluteFill, Easing, interpolate, useCurrentFrame } from 'remotion';
import '@fontsource-variable/jetbrains-mono';
import { WORDMARK_D } from './wordmark';

const C = { bg: '#141418', bone: '#F4F4F1', ash: '#77777C', signal: '#F2580F' };
const k = { extrapolateLeft: 'clamp', extrapolateRight: 'clamp' } as const;
const move = Easing.bezier(0.7, 0, 0.2, 1);
const out = Easing.bezier(0.16, 1, 0.3, 1);

// lockup: square (x-height) + gap + wordmark, centred
const W = 760, S = W / 9007, XH = 1118 * S, GAP = 34;
const LEFT = (1080 - (XH + GAP + W)) / 2;
const BASE = 675 + XH / 2;
const WX = LEFT + XH + GAP - 91 * S;
const sx = (u: number) => WX + u * S;
const sy = (v: number) => BASE + v * S;

type Pt = [number, number];
const mix = (a: Pt, b: Pt, t: number): Pt => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t];

// An arch of the first "m": two cubics meeting at the apex. s = 0 is a pointed peak, s = 1 the real curve.
type Arch = { p0: Pt; a: Pt; p3: Pt; l1: Pt; l2: Pt; r1: Pt; r2: Pt };
const ARCHES: Arch[] = [
  { p0: [398, -919], a: [710, -1132], p3: [1013, -919], l1: [455, -1055], l2: [570, -1132], r1: [845, -1132], r2: [965, -1052] },
  { p0: [1025, -919], a: [1361, -1132], p3: [1714, -752], l1: [1085, -1058], l2: [1205, -1132], r1: [1580, -1132], r2: [1714, -985] },
  { p0: [1404, -690], a: [1231, -876], p3: [1052, -682], l1: [1404, -812], l2: [1332, -876], r1: [1125, -876], r2: [1052, -795] },
  { p0: [752, -698], a: [582, -876], p3: [400, -670], l1: [752, -805], l2: [682, -876], r1: [485, -876], r2: [400, -780] },
];
const shape = (g: Arch, s: number) => {
  const nl: Pt = [g.a[0] + Math.sign(g.p0[0] - g.a[0]) * 22, g.a[1]];
  const nr: Pt = [g.a[0] + Math.sign(g.p3[0] - g.a[0]) * 22, g.a[1]];
  return {
    l1: mix(mix(g.p0, g.a, 0.34), g.l1, s), l2: mix(nl, g.l2, s),
    r1: mix(nr, g.r1, s), r2: mix(mix(g.a, g.p3, 0.66), g.r2, s),
  };
};
const curve = (g: Arch, s: number) => {
  const c = shape(g, s);
  return `C${c.l1} ${c.l2} ${g.a}C${c.r1} ${c.r2} ${g.p3}`;
};
const firstM = (s: number[]) =>
  `M91 0V-1118H384V-919H398${curve(ARCHES[0], s[0])}H1025${curve(ARCHES[1], s[1])}V0H1404V-690${curve(ARCHES[2], s[2])}V0H752V-698${curve(ARCHES[3], s[3])}V0Z`;
const REST = WORDMARK_D.slice(WORDMARK_D.indexOf('Z') + 1);

// Anchors only on real corners, the way a designer places them.
const corners = (d: string) => {
  const found: Pt[] = [];
  let pts: { p: Pt; inT: Pt; outT: Pt }[] = [];
  let cur: Pt = [0, 0], start: Pt = [0, 0];
  const sub = (a: Pt, b: Pt): Pt => [a[0] - b[0], a[1] - b[1]];
  const seg = (end: Pt, first: Pt, last: Pt) => {
    if (end[0] === cur[0] && end[1] === cur[1]) return;
    if (pts.length) pts[pts.length - 1].outT = sub(first, cur);
    pts.push({ p: end, inT: sub(end, last), outT: [0, 0] });
    cur = end;
  };
  for (const [, cmd, rest] of d.matchAll(/([MLHVQZ])([^MLHVQZ]*)/g)) {
    const n = (rest.match(/-?\d+(\.\d+)?/g) ?? []).map(Number);
    if (cmd === 'M') { cur = start = [n[0], n[1]]; pts = [{ p: cur, inT: [0, 0], outT: [0, 0] }]; }
    else if (cmd === 'L') seg([n[0], n[1]], [n[0], n[1]], cur);
    else if (cmd === 'H') seg([n[0], cur[1]], [n[0], cur[1]], cur);
    else if (cmd === 'V') seg([cur[0], n[0]], [cur[0], n[0]], cur);
    else if (cmd === 'Q') seg([n[2], n[3]], [n[0], n[1]], [n[0], n[1]]);
    else {
      seg(start, start, cur);
      if (pts.length > 1) { pts[0].inT = pts[pts.length - 1].inT; pts.pop(); }
      for (const q of pts) {
        const a = Math.atan2(q.inT[1], q.inT[0]), b = Math.atan2(q.outT[1], q.outT[0]);
        const turn = Math.abs(Math.atan2(Math.sin(b - a), Math.cos(b - a)));
        if (turn > 0.5 && !found.some((o) => Math.hypot(o[0] - q.p[0], o[1] - q.p[1]) < 110)) found.push(q.p);
      }
    }
  }
  return found;
};
const M_CORNERS: Pt[] = [[91, 0], [91, -1118], [384, -1118], [398, -919], [1025, -919], [1714, 0], [1404, 0], [1052, 0], [752, 0], [400, 0]];
const ANCHORS = [...M_CORNERS, ...ARCHES.map((g) => g.a), ...corners(REST)];

const FOCUS: Pt = [sx(902), sy(-930)];
const ZOOM = 7;

export const Draw: React.FC = () => {
  const f = useCurrentFrame();
  const slide = interpolate(f, [0, 18], [0, 1], { ...k, easing: move });
  const size = interpolate(slide, [0, 1], [160, XH]);
  const qx = interpolate(slide, [0, 1], [460, LEFT]);
  const qy = interpolate(slide, [0, 1], [595, BASE - XH]);
  const draw = interpolate(f, [10, 34], [0, 1], { ...k, easing: Easing.bezier(0.4, 0, 0.2, 1) });
  const dive = interpolate(f, [32, 47, 73, 87], [0, 1, 1, 0], { ...k, easing: move });
  const z = Math.exp(dive * Math.log(ZOOM)) * (1 + 0.03 * dive * interpolate(f, [47, 73], [0, 1], k));
  const t = Math.min((1 - 1 / z) / (1 - 1 / ZOOM), 1);
  const cx = 540 + (FOCUS[0] - 540) * t, cy = 675 + (FOCUS[1] - 675) * t;
  // each arch is pulled smooth by its handles, one after the other
  const smooth = [48, 55, 59, 52].map((at) => interpolate(f, [at, at + 13], [0, 1], { ...k, easing: move }));
  const bars = [48, 55, 59, 52].map((at) => interpolate(f, [at - 5, at, 72, 77], [0, 1, 1, 0], k));
  const label = interpolate(f, [80, 89], [0, 1], { ...k, easing: out });
  const px = (v: number) => v / z;
  const edge = sx(0) + 9100 * S * draw;
  return (
    <AbsoluteFill style={{ background: C.bg }}>
      <svg width={1080} height={1350}>
        <g transform={`translate(540 675) scale(${z}) translate(${-cx} ${-cy})`}>
          <rect x={qx} y={qy} width={size} height={size} fill={C.signal} />
          {draw > 0 ? (
            <g transform={`translate(${WX} ${BASE}) scale(${S})`} style={{ clipPath: undefined }}>
              <clipPath id="reveal"><rect x={0} y={-1700} width={9200 * draw} height={1900} /></clipPath>
              <path d={firstM(smooth) + REST} clipPath="url(#reveal)" fill="none" stroke={C.bone} strokeWidth={2} vectorEffect="non-scaling-stroke" />
            </g>
          ) : null}
          {ANCHORS.map(([u, v], i) => (draw > 0 && sx(u) <= edge
            ? <rect key={i} x={sx(u) - px(4.5)} y={sy(v) - px(4.5)} width={px(9)} height={px(9)} fill={C.signal} />
            : null))}
          {ARCHES.map((g, i) => {
            const c = shape(g, smooth[i]);
            const ends = [c.l2, c.r1].map(([u, v]) => [sx(u), sy(v)] as Pt);
            return (
              <g key={i} opacity={bars[i]}>
                <line x1={ends[0][0]} y1={ends[0][1]} x2={ends[1][0]} y2={ends[1][1]} stroke={C.signal} strokeWidth={px(3)} />
                {ends.map(([x, y], j) => <circle key={j} cx={x} cy={y} r={px(10)} fill={C.bg} stroke={C.signal} strokeWidth={px(3)} />)}
                <rect x={sx(g.a[0]) - px(10)} y={sy(g.a[1]) - px(10)} width={px(20)} height={px(20)} fill={C.signal} />
              </g>
            );
          })}
        </g>
      </svg>
      <div style={{ position: 'absolute', right: LEFT, top: BASE + 54, fontFamily: '"JetBrains Mono Variable", monospace', fontSize: 30, letterSpacing: '0.06em', color: C.bone, opacity: label, translate: `0px ${(1 - label) * 14}px` }}>CREATIVE</div>
    </AbsoluteFill>
  );
};
