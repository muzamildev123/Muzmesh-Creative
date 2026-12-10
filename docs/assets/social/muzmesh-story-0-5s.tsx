// Storyboard shot 2 (2-5 s): the square moves left, the wordmark draws as outlines, dive into a curve, pull out. Draft.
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
const WX = LEFT + XH + GAP - 91 * S; // screen x of path unit 0
const sx = (u: number) => WX + u * S;
const sy = (v: number) => BASE + v * S;

type Pt = [number, number];
const anchors: Pt[] = [];
const handles: { c: Pt; a: Pt; b: Pt }[] = [];
(() => {
  let cur: Pt = [0, 0];
  for (const [, cmd, rest] of WORDMARK_D.matchAll(/([MLHVQCZ])([^MLHVQCZ]*)/g)) {
    const n = (rest.match(/-?\d+(\.\d+)?/g) ?? []).map(Number);
    const prev = cur;
    if (cmd === 'M' || cmd === 'L') cur = [n[0], n[1]];
    else if (cmd === 'H') cur = [n[0], cur[1]];
    else if (cmd === 'V') cur = [cur[0], n[0]];
    else if (cmd === 'Q') { cur = [n[2], n[3]]; handles.push({ c: [n[0], n[1]], a: prev, b: cur }); }
    else if (cmd === 'C') cur = [n[4], n[5]];
    else continue;
    anchors.push(cur);
  }
})();

// the dive target: the top of the first m's shoulder, with its two handles
const APEX: Pt = [sx(710), sy(-1132)];
const H1: Pt = [sx(597), sy(-1132)], H2: Pt = [sx(825), sy(-1132)];
const ZOOM = 9;

export const Draw: React.FC = () => {
  const f = useCurrentFrame();
  const slide = interpolate(f, [0, 20], [0, 1], { ...k, easing: move });
  const size = interpolate(slide, [0, 1], [160, XH]);
  const qx = interpolate(slide, [0, 1], [540 - 80, LEFT]);
  const qy = interpolate(slide, [0, 1], [675 - 80, BASE - XH]);
  const draw = interpolate(f, [12, 40], [0, 1], { ...k, easing: Easing.bezier(0.4, 0, 0.2, 1) });
  const dive = interpolate(f, [38, 56, 66, 83], [0, 1, 1, 0], { ...k, easing: move });
  const z = Math.exp(dive * Math.log(ZOOM)) * interpolate(f, [56, 66], [1, 1.04], k) ** dive;
  const fx = interpolate(dive, [0, 1], [540, APEX[0]]), fy = interpolate(dive, [0, 1], [675, APEX[1]]);
  // keep the focus point travelling smoothly while the scale grows
  const t = dive === 0 ? 0 : (1 - 1 / z) / (1 - 1 / ZOOM);
  const cx = 540 + (APEX[0] - 540) * Math.min(t, 1), cy = 675 + (APEX[1] - 675) * Math.min(t, 1);
  void fx; void fy;
  const handle = interpolate(f, [48, 62], [0, 1], { ...k, easing: out }) * interpolate(f, [70, 78], [1, 0], k);
  const label = interpolate(f, [80, 89], [0, 1], { ...k, easing: out });
  const px = (v: number) => v / z;
  return (
    <AbsoluteFill style={{ background: C.bg }}>
      <svg width={1080} height={1350}>
        <g transform={`translate(540 675) scale(${z}) translate(${-cx} ${-cy})`}>
          <g stroke={C.ash} strokeWidth={1.5} fill="none">
            <line x1={540} y1={35} x2={540} y2={1315} vectorEffect="non-scaling-stroke" opacity={0.2 * (1 - slide)} />
            <line x1={40} y1={675} x2={1040} y2={675} vectorEffect="non-scaling-stroke" opacity={0.2 * (1 - slide)} />
            {[BASE, BASE - XH].map((y) => <line key={y} x1={0} y1={y} x2={1080 * draw} y2={y} vectorEffect="non-scaling-stroke" opacity={0.45} strokeDasharray="6 8" />)}
          </g>
          <rect x={qx} y={qy} width={size} height={size} fill={C.signal} />
          <g transform={`translate(${WX} ${BASE}) scale(${S})`}>
            <path d={WORDMARK_D} fill="none" stroke={C.bone} strokeOpacity={draw > 0 ? 0.85 : 0} strokeWidth={1.6} vectorEffect="non-scaling-stroke" style={{ clipPath: `inset(-10% ${100 - draw * 101}% -10% -1%)` }} />
          </g>
          {handles.map((h, i) => {
            const on = sx(h.c[0]) < sx(0) + (9100 * S) * draw ? 0.45 * (1 - 0.7 * dive) : 0;
            return <path key={i} d={`M${sx(h.a[0])} ${sy(h.a[1])}L${sx(h.c[0])} ${sy(h.c[1])}L${sx(h.b[0])} ${sy(h.b[1])}`} fill="none" stroke={C.signal} strokeWidth={px(1)} opacity={on} />;
          })}
          {anchors.map(([u, v], i) => (sx(u) < sx(0) + 9100 * S * draw
            ? <rect key={i} x={sx(u) - px(3.5)} y={sy(v) - px(3.5)} width={px(7)} height={px(7)} fill={C.signal} />
            : null))}
          <g opacity={handle}>
            <line x1={APEX[0] + (H1[0] - APEX[0]) * handle} y1={H1[1]} x2={APEX[0] + (H2[0] - APEX[0]) * handle} y2={H2[1]} stroke={C.signal} strokeWidth={px(3)} />
            {[H1, H2].map(([x, y]) => <circle key={x} cx={APEX[0] + (x - APEX[0]) * handle} cy={y} r={px(11)} fill={C.bg} stroke={C.signal} strokeWidth={px(3)} />)}
            <rect x={APEX[0] - px(11)} y={APEX[1] - px(11)} width={px(22)} height={px(22)} fill={C.signal} />
          </g>
        </g>
      </svg>
      <div style={{ position: 'absolute', right: LEFT, top: BASE + 54, fontFamily: '"JetBrains Mono Variable", monospace', fontSize: 30, letterSpacing: '0.06em', color: C.bone, opacity: label, translate: `0px ${(1 - label) * 14}px` }}>CREATIVE</div>
    </AbsoluteFill>
  );
};
