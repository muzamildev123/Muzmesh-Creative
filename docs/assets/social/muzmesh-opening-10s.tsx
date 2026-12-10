// Opening (0-5 s), Brand v2: the logo gets made on a design canvas. Pen tool draws the "m", the other letters build
// from their own strokes, the word is selected, and the orange full stop is dragged into place. Draft.
import React from 'react';
import { AbsoluteFill, Audio, Easing, Sequence, interpolate, staticFile, useCurrentFrame } from 'remotion';
import { getBoundingBox, getLength, getPointAtLength } from '@remotion/paths';
import '@fontsource-variable/inter-tight';
import '@fontsource-variable/jetbrains-mono';
import { WORDMARK_D } from './wordmark';

const C = { black: '#000000', raise: '#141418', graphite: '#2C2C35', bone: '#F4F4F1', ash: '#77777C', signal: '#F2580F', onAccent: '#0E0E10' };
const MONO = '"JetBrains Mono Variable", monospace';
const k = { extrapolateLeft: 'clamp', extrapolateRight: 'clamp' } as const;
const out = Easing.bezier(0.33, 1, 0.68, 1);
const move = Easing.bezier(0.45, 0, 0.2, 1);
const at = (f: number, s: number, d: number, e = out) => interpolate(f, [s, s + d], [0, 1], { ...k, easing: e });

// split the wordmark into letters (a counter inside a letter joins that letter)
const LETTERS = (() => {
  const parts = WORDMARK_D.split('Z').map((s) => s.trim()).filter(Boolean).map((s) => `${s}Z`);
  const list: { d: string; main: string; x1: number; x2: number; y1: number; y2: number }[] = [];
  for (const p of parts) {
    const b = getBoundingBox(p);
    const last = list[list.length - 1];
    if (last && b.x1 >= last.x1 - 5 && b.x2 <= last.x2 + 5) last.d += p;
    else list.push({ d: p, main: p, x1: b.x1, x2: b.x2, y1: b.y1, y2: b.y2 });
  }
  return list;
})();
const M = LETTERS[0];
const M_LEN = getLength(M.main);
const M_ANCHORS: [number, number][] = [[91, 0], [91, -1118], [384, -1118], [398, -919], [710, -1132], [1013, -919], [1361, -1132], [1714, -752], [1714, 0], [1404, 0], [1404, -690], [1231, -876], [1052, -682], [1052, 0], [752, 0], [752, -698], [582, -876], [400, -670], [400, 0]];
// where along the outline each anchor sits
const SAMPLES = Array.from({ length: 600 }, (_, i) => getPointAtLength(M.main, (M_LEN * i) / 599));
const ANCHOR_T = M_ANCHORS.map(([x, y]) => {
  let best = 0, dist = 1e9;
  SAMPLES.forEach((p, i) => { const d = Math.hypot(p!.x - x, p!.y - y); if (d < dist) { dist = d; best = i; } });
  return best / 599;
});

const S = 760 / 9007;            // path units -> px at zoom 1
const BASE = 720;                // baseline on screen
const STOP = 1118 * S * 0.27;    // the full stop
const STOP_GAP = 12;
// Time map: output frame (60 fps) -> written frame. The pen on the "m" gets more time (it covers the most
// distance on screen, zoomed in), then the pace eases up evenly to the rest of the film.
const TIMELINE = (() => {
  const list = [0];
  for (let i = 1; i < 600; i++) {
    const p = Math.min(1, Math.max(0, (i / 60 - 2.3) / 1.2));
    list.push(list[i - 1] + (11.8 + (17.5 - 11.8) * p * p * (3 - 2 * p)) / 60);
  }
  return list;
})();
const when = (t: number) => TIMELINE.findIndex((v) => v >= t);
const START = 42, STEP = 8;      // letters 2..7
const FROM = ['top', 'left', 'bottom', 'left', 'top', 'bottom'] as const; // the stroke direction each one builds in

const Cursor: React.FC<{ x: number; y: number; down?: boolean }> = ({ x, y, down }) => (
  <g transform={`translate(${x} ${y}) scale(${down ? 1.35 : 1.5})`}>
    <path d="M0 0V30L8 23L13.5 35L19 32.5L13.5 21H24Z" fill={C.bone} stroke={C.black} strokeWidth={1.6} strokeLinejoin="round" />
    <rect x={20} y={32} width={62} height={20} rx={4} fill={C.signal} />
    <text x={51} y={46} textAnchor="middle" fontFamily={MONO} fontSize={11} fill={C.onAccent}>muzmesh</text>
  </g>
);

const Toolbar: React.FC<{ tool: number; o: number }> = ({ tool, o }) => (
  <g transform="translate(414 1180)" opacity={o}>
    <rect width={252} height={76} rx={18} fill={C.raise} stroke={C.graphite} />
    {[0, 1, 2].map((i) => (
      <g key={i} transform={`translate(${14 + i * 80} 8)`}>
        <rect width={64} height={60} rx={12} fill={tool === i ? C.bone : 'transparent'} />
        <g transform="translate(16 14)" fill="none" stroke={tool === i ? C.black : C.bone} strokeWidth={2.2} strokeLinejoin="round" strokeLinecap="round">
          {i === 0 ? <path d="M6 2V28L13 21L18 31L23 29L18 19H28Z" /> : null}
          {i === 1 ? <><path d="M16 2L27 17L21 26H11L5 17Z" /><path d="M16 2V14" /><circle cx={16} cy={17} r={3} /><path d="M11 31H21" /></> : null}
          {i === 2 ? <rect x={4} y={4} width={24} height={24} rx={2} /> : null}
        </g>
      </g>
    ))}
  </g>
);

export const Studio: React.FC = () => {
  const f = TIMELINE[Math.min(useCurrentFrame(), 599)]; // timings below are in written frames
  const pen = at(f, -3, 36, Easing.bezier(0.4, 0.05, 0.5, 0.95));
  const mFill = at(f, 33, 9, move);

  // how far right the word currently reaches (path units), and the camera that keeps it centred
  let right = M.x2;
  LETTERS.slice(1).forEach((l, i) => { right += (l.x2 - right) * at(f, START + i * STEP, 16, move); });
  const zoom = interpolate(at(f, 36, 40, move), [0, 1], [2.7, 1]);
  const stopIn = at(f, 108, 20, move);
  const wordPx = (right - M.x1) * S + stopIn * (STOP + STOP_GAP);
  const left = 540 - (wordPx * zoom) / 2;
  const midY = BASE - 559 * S;
  const X = (u: number) => left + (u - M.x1) * S * zoom;
  const Y = (v: number) => 675 + (BASE + v * S - midY) * zoom;

  const tip = getPointAtLength(M.main, M_LEN * Math.min(pen, 0.9999))!;
  const select = at(f, 96, 10) * (1 - at(f, 130, 6));
  const box = { x: X(M.x1) - 14, y: Y(-1490) - 14, w: (LETTERS[6].x2 - M.x1) * S * zoom + 28, h: 1512 * S * zoom + 28 };
  // the full stop's home, and the swatch it is dragged from
  const home = { x: X(LETTERS[6].x2) + STOP_GAP, y: Y(0) - STOP };
  const chip = { x: 690, y: 880 };
  const sx = chip.x + 22 + (home.x - chip.x - 22) * stopIn;
  const sy = chip.y + 22 + (home.y - chip.y - 22) * stopIn - Math.sin(stopIn * Math.PI) * 60;

  // cursor: follows the pen, hops letter to letter, selects, drags the stop, leaves
  let cur = { x: X(tip.x), y: Y(tip.y) };
  const go = (to: { x: number; y: number }, s: number, d: number) => {
    const t = at(f, s, d, move);
    cur = { x: cur.x + (to.x - cur.x) * t, y: cur.y + (to.y - cur.y) * t };
  };
  LETTERS.slice(1).forEach((l, i) => go({ x: X(l.x2), y: Y(l.y2) }, START - 5 + i * STEP, 11));
  go({ x: box.x + box.w, y: box.y }, 92, 10);
  go({ x: chip.x + 40, y: chip.y + 40 }, 101, 7);
  if (f >= 108) cur = { x: sx + 16, y: sy + 16 };
  go({ x: 940, y: 1120 }, 130, 18);
  const chipO = at(f, 98, 8) * (1 - at(f, 126, 6));
  const label = at(f, 134, 12);
  const tool = f < 38 ? 1 : f < 94 ? 2 : 0;

  return (
    <AbsoluteFill style={{ background: C.black }}>
      <AbsoluteFill style={{ backgroundImage: `radial-gradient(${C.graphite} 1.6px, transparent 1.7px)`, backgroundSize: '48px 48px', backgroundPosition: '12px 3px' }} />
      <svg width={1080} height={1350} style={{ position: 'absolute', inset: 0 }}>
        {/* x-height and baseline guides */}
        <g stroke={C.signal} strokeWidth={1} opacity={0.45 * (1 - at(f, 128, 10))}>
          {[-1118, 0].map((v) => <line key={v} x1={0} x2={1080 * at(f, 0, 18)} y1={Y(v)} y2={Y(v)} />)}
        </g>

        <g transform={`translate(${X(0)} ${Y(0)}) scale(${S * zoom})`}>
          {/* the m: drawn with the pen, then filled */}
          <path d={M.d} fill={C.bone} opacity={mFill} />
          <path d={M.main} fill="none" stroke={C.bone} strokeWidth={2.5} vectorEffect="non-scaling-stroke" pathLength={1} strokeDasharray="1 1" strokeDashoffset={1 - pen} opacity={1 - mFill} />
          {/* the rest: each builds along its own stroke direction */}
          {LETTERS.slice(1).map((l, i) => {
            const grow = at(f, START + i * STEP, 15, move);
            const fill = at(f, START + 6 + i * STEP, 14, move);
            const w = l.x2 - l.x1 + 40, h = l.y2 - l.y1 + 40;
            const dir = FROM[i];
            const clip = (t: number) => ({
              x: l.x1 - 20,
              y: dir === 'bottom' ? l.y2 + 20 - h * t : l.y1 - 20,
              width: dir === 'left' ? w * t : w,
              height: dir === 'left' ? h : h * t,
            });
            return grow > 0 ? (
              <g key={i}>
                <clipPath id={`g${i}`}><rect {...clip(grow)} /></clipPath>
                <clipPath id={`f${i}`}><rect {...clip(fill)} /></clipPath>
                <path d={l.d} fill="none" stroke={C.bone} strokeWidth={2} vectorEffect="non-scaling-stroke" clipPath={`url(#g${i})`} opacity={1 - fill} />
                <path d={l.d} fill={C.bone} clipPath={`url(#f${i})`} />
              </g>
            ) : null;
          })}
        </g>

        {/* anchor points of the m while it is being drawn */}
        {M_ANCHORS.map(([x, y], i) => (pen >= ANCHOR_T[i] - 0.005 && mFill < 1 ? (
          <rect key={i} x={X(x) - 6} y={Y(y) - 6} width={12} height={12} fill={C.black} stroke={C.signal} strokeWidth={2.5} opacity={Math.min(1, (pen - ANCHOR_T[i] + 0.005) / 0.05) * (1 - mFill)} />
        ) : null))}

        {/* selection frame around the letter being built */}
        {LETTERS.slice(1).map((l, i) => {
          const s = START + i * STEP;
          if (f < s || f >= s + STEP + (i === 5 ? 6 : 0)) return null;
          const x = X(l.x1), y = Y(l.y1), w = (l.x2 - l.x1) * S * zoom, h = (l.y2 - l.y1) * S * zoom;
          return (
            <g key={i} opacity={at(f, s, 3) * (i === 5 ? 1 - at(f, s + STEP + 2, 4) : 1)}>
              <rect x={x} y={y} width={w} height={h} fill="none" stroke={C.signal} strokeWidth={1.5} />
              {[[x, y], [x + w, y], [x, y + h], [x + w, y + h]].map(([a, b], j) => <rect key={j} x={a - 5} y={b - 5} width={10} height={10} fill={C.bone} stroke={C.signal} strokeWidth={1.5} />)}
            </g>
          );
        })}

        {/* whole-logo selection with its size */}
        <g opacity={select}>
          <rect x={box.x} y={box.y} width={box.w} height={box.h} fill="none" stroke={C.signal} strokeWidth={1.5} />
          {[[0, 0], [1, 0], [0, 1], [1, 1]].map(([a, b]) => <rect key={`${a}${b}`} x={box.x + a * box.w - 6} y={box.y + b * box.h - 6} width={12} height={12} fill={C.bone} stroke={C.signal} strokeWidth={1.5} />)}
          <rect x={box.x + box.w / 2 - 70} y={box.y + box.h + 14} width={140} height={34} rx={6} fill={C.signal} />
          <text x={box.x + box.w / 2} y={box.y + box.h + 37} textAnchor="middle" fontFamily={MONO} fontSize={20} fill={C.onAccent}>760 × 128</text>
        </g>

        {/* fill swatch */}
        <g opacity={chipO}>
          <rect x={chip.x} y={chip.y} width={250} height={84} rx={16} fill={C.raise} stroke={C.graphite} />
          <rect x={chip.x + 22} y={chip.y + 22} width={40} height={40} rx={6} fill={C.signal} />
          <text x={chip.x + 80} y={chip.y + 50} fontFamily={MONO} fontSize={24} fill={C.bone}>#F2580F</text>
        </g>
        {f >= 108 ? <rect x={sx} y={sy} width={interpolate(stopIn, [0, 1], [40, STOP])} height={interpolate(stopIn, [0, 1], [40, STOP])} fill={C.signal} /> : null}

        <Toolbar tool={tool} o={1 - at(f, 130, 10)} />
        <g opacity={1 - at(f, 142, 6)}><Cursor x={cur.x} y={cur.y} down={f >= 108 && f < 128} /></g>
      </svg>
      <div style={{ position: 'absolute', left: 0, right: 0, top: Y(0) + 64, textAlign: 'center', fontFamily: MONO, fontSize: 30, letterSpacing: '0.06em', color: C.bone, opacity: label, translate: `0px ${(1 - label) * 14}px` }}>CREATIVE · LIVE IN 5 DAYS</div>

      {/* no music: the track is supplied separately and mixed in after the render */}
      {[1, 33, 96].map((t) => <Sequence key={t} from={when(t)}><Audio src={staticFile('sfx/mixkit-3124.wav')} volume={0.4} /></Sequence>)}
      <Sequence from={when(126)}><Audio src={staticFile('sfx/mixkit-2070.wav')} volume={0.45} /></Sequence>
    </AbsoluteFill>
  );
};
