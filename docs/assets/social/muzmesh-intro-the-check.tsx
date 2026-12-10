// Intro scene "on the dots" (15.5 s, 60 fps), Brand v2. The dotted workbench is the checker: the AI drafts a page whose
// pieces sit off the dots, the grid ripples and flags what is wrong, a person selects it all and every piece snaps onto
// the dots, then signs it off by placing the orange full stop. Draft.
import React, { useLayoutEffect, useRef, useState } from 'react';
import { AbsoluteFill, Audio, Easing, Sequence, continueRender, delayRender, interpolate, staticFile, useCurrentFrame } from 'remotion';
import '@fontsource-variable/inter-tight';
import '@fontsource-variable/jetbrains-mono';

const C = { black: '#000000', raise: '#0E0E10', card: '#141418', graphite: '#2C2C35', bone: '#F4F4F1', ash: '#77777C', signal: '#F2580F', onAccent: '#0E0E10' };
const MONO = '"JetBrains Mono Variable", monospace';
const SANS = '"Inter Tight Variable", sans-serif';
const k = { extrapolateLeft: 'clamp', extrapolateRight: 'clamp' } as const;
const move = Easing.bezier(0.45, 0, 0.2, 1);
const soft = Easing.bezier(0.33, 1, 0.68, 1);
const at = (t: number, s: number, d: number, e = soft) => interpolate(t, [s, s + d], [0, 1], { ...k, easing: e });

const COLS = 23, ROWS = 29;
type Piece = { bbox: [number, number, number, number]; d: [number, number, number]; tag?: string };
const PIECES: Piece[] = [
  { bbox: [60, 195, 960, 48], d: [14, -22, -1.4], tag: 'OFF THE DOTS' },
  { bbox: [60, 339, 300, 36], d: [-26, 34, 2] },
  { bbox: [60, 440, 560, 215], d: [22, 18, -2.5], tag: 'LOOSE TRACKING' },
  { bbox: [60, 740, 520, 100], d: [-18, 26, 1.2] },
  { bbox: [60, 915, 300, 72], d: [30, -14, 3] },
  { bbox: [588, 339, 432, 624], d: [-20, 30, 2.2], tag: 'ACCENT TOO LARGE' },
];
const SNAP = (i: number) => 7.9 + 0.6 * i;
const FS = 112;

type Ripple = { t0: number; x: number; y: number; speed: number; width: number; life: number; color: string };

const Cursor: React.FC<{ x: number; y: number; down: boolean }> = ({ x, y, down }) => (
  <g transform={`translate(${x} ${y}) scale(${down ? 1.35 : 1.5})`}>
    <path d="M0 0 L0 22 L6 17 L10 26 L14 24 L10 15 L18 15 Z" fill={C.bone} stroke={C.black} strokeWidth={1.4} strokeLinejoin="round" />
    <g transform={`translate(${x > 800 ? -96 : 14} 26)`}><rect width={96} height={26} rx={6} fill={C.signal} /><text x={48} y={18} textAnchor="middle" fontFamily={MONO} fontSize={14} fill={C.onAccent}>muzmesh</text></g>
  </g>
);

export const Dots: React.FC = () => {
  const t = useCurrentFrame() / 60;
  // where the headline's last letter ends once it is set tight (measured in the browser)
  const mRef = useRef<HTMLSpanElement>(null);
  const [xEnd, setXEnd] = useState(560);
  const [h] = useState(() => delayRender('measure headline'));
  useLayoutEffect(() => {
    document.fonts.load(`500 ${FS}px "Inter Tight Variable"`).then(() => { if (mRef.current) setXEnd(60 + mRef.current.getBoundingClientRect().width); continueRender(h); });
  }, [h]);

  const E = PIECES.map((_, i) => at(t, 0.8 + 0.45 * i, 1.0));
  const S = PIECES.map((_, i) => at(t, SNAP(i), 0.9, move));
  const landed = PIECES.filter((_, i) => t >= SNAP(i) + 0.7).length;
  const stopX = xEnd + 8, stopY = 627 - 22;
  const stopIn = at(t, 13.1, 0.3, Easing.bezier(0.34, 1.56, 0.64, 1));

  const ripples: Ripple[] = [
    { t0: 3.8, x: 540, y: 675, speed: 640, width: 80, life: 2.6, color: C.bone },
    ...PIECES.map((p, i) => ({ t0: SNAP(i) + 0.55, x: p.bbox[0] + p.bbox[2] / 2, y: p.bbox[1] + p.bbox[3] / 2, speed: 380, width: 50, life: 1.0, color: C.signal })),
    { t0: 13.2, x: stopX, y: stopY, speed: 1300, width: 120, life: 1.8, color: C.bone },
  ];
  const dots: React.ReactNode[] = [];
  for (let i = 0; i < COLS; i++) for (let j = 0; j < ROWS; j++) {
    const x = 12 + 48 * i, y = 3 + 48 * j;
    let best = 0, col = C.bone;
    for (const r of ripples) {
      const age = t - r.t0;
      if (age < 0 || age > r.life) continue;
      const d = Math.hypot(x - r.x, y - r.y), rad = r.speed * age;
      const b = Math.exp(-(((d - rad) / r.width) ** 2)) * (1 - age / r.life);
      if (b > best) { best = b; col = r.color; }
    }
    dots.push(<circle key={`${i}-${j}`} cx={x} cy={y} r={1.6 + best * 2.6} fill={best > 0.04 ? col : C.graphite} opacity={best > 0.04 ? Math.min(1, 0.35 + best) : 1} />);
  }

  const xf = (i: number) => {
    const [dx, dy, r] = PIECES[i].d, s = S[i], [bx, by, bw, bh] = PIECES[i].bbox, ey = (1 - E[i]) * (i % 2 ? 620 : -520);
    return `translate(${dx * (1 - s)} ${dy * (1 - s) + ey}) rotate(${r * (1 - s)} ${bx + bw / 2} ${by + bh / 2})`;
  };
  const po = (i: number) => Math.min(1, E[i] * 2.5);
  const tr = (FS * (0.02 + (-0.045 - 0.02) * S[2]));
  const fixImg = S[5];

  // status line
  const stat = (a: number, b: number) => at(t, a, 0.4) * (1 - at(t, b, 0.4));

  // cursor
  const KT = [6.2, 6.6, 7.6, 9.0, 11.6, 12.0, 13.1, 13.9];
  const cx = interpolate(t, KT, [1060, 30, 1050, 820, 700, 1000, stopX + 10, 1040], { ...k, easing: move });
  const cy = interpolate(t, KT, [1100, 150, 1010, 700, 900, 132, stopY + 10, 800], { ...k, easing: move });
  const cursorO = at(t, 6.2, 0.3) * (1 - at(t, 13.7, 0.3));
  const down = (t >= 6.6 && t < 7.6) || (t >= 12.0 && t < 13.1);
  const marquee = at(t, 6.6, 1.0, move) * (1 - at(t, 7.7, 0.3));
  const sq = at(t, 11.9, 0.3) * (t < 13.1 ? 1 : 0);
  const sqX = interpolate(t, [12.0, 13.1], [1000, stopX + 10], { ...k, easing: move }), sqY = interpolate(t, [12.0, 13.1], [132, stopY + 10], { ...k, easing: move });

  return (
    <AbsoluteFill style={{ background: C.black }}>
      <span ref={mRef} style={{ position: 'absolute', left: 0, top: -999, fontFamily: SANS, fontWeight: 500, fontSize: FS, letterSpacing: '-0.045em', whiteSpace: 'nowrap' }}>five days</span>
      <svg width={1080} height={1350} style={{ position: 'absolute', inset: 0 }}>
        <g opacity={at(t, 0.2, 0.8)}>{dots}</g>

        {PIECES.map((p, i) => (
          <g key={i} transform={xf(i)} opacity={po(i)}>
            {i === 0 && <>
              <rect x={60} y={195} width={960} height={48} rx={24} fill={C.raise} stroke={C.graphite} />
              <rect x={92} y={213} width={120} height={12} rx={6} fill={C.graphite} />
              {[0, 1, 2].map((n) => <rect key={n} x={780 + n * 76} y={215} width={56} height={8} rx={4} fill={C.graphite} />)}
            </>}
            {i === 1 && <>
              <rect x={60} y={339} width={290} height={36} rx={18} fill="none" stroke={C.graphite} />
              <rect x={80} y={354} width={5} height={5} fill={C.signal} />
              <text x={98} y={363} fontFamily={MONO} fontSize={16} letterSpacing="0.06em" fill={C.ash}>5-DAY LAUNCH KIT</text>
            </>}
            {i === 2 && <>
              <text x={60} y={531} fontFamily={SANS} fontWeight={500} fontSize={FS} letterSpacing={tr} fill={C.ash}>Live in</text>
              <text x={60} y={627} fontFamily={SANS} fontWeight={500} fontSize={FS} letterSpacing={tr} fill={C.bone}>five days</text>
            </>}
            {i === 3 && <>
              <text x={60} y={771} fontFamily={SANS} fontSize={30} letterSpacing="-0.02em" fill={C.ash}>Logo, brand, website,</text>
              <text x={60} y={819} fontFamily={SANS} fontSize={30} letterSpacing="-0.02em" fill={C.ash}>copy and first posts.</text>
            </>}
            {i === 4 && <>
              <rect x={60} y={915} width={300} height={72} rx={36} fill={C.signal} />
              <text x={210} y={961} textAnchor="middle" fontFamily={SANS} fontWeight={600} fontSize={28} letterSpacing="-0.01em" fill={C.onAccent}>Plan my launch</text>
            </>}
            {i === 5 && <>
              <rect x={588} y={339} width={432} height={624} rx={28} fill={C.signal} opacity={1 - fixImg} />
              <rect x={588} y={339} width={432} height={624} rx={28} fill={C.raise} stroke={C.graphite} opacity={fixImg} />
              <path d="M628 900 C730 700 880 640 990 700" fill="none" stroke={C.bone} strokeWidth={3} strokeLinecap="round" opacity={fixImg} />
              <rect x={983} y={693} width={14} height={14} fill={C.signal} opacity={fixImg} />
            </>}
            {/* flag: corner marks follow the piece */}
            {(() => {
              const [bx, by, bw, bh] = p.bbox, f = at(t, 4.3 + 0.2 * i, 0.3) * (1 - S[i]), L = 22;
              return f > 0 ? (
                <g opacity={f} fill="none" stroke={C.signal} strokeWidth={2.5} strokeLinecap="round">
                  <path d={`M${bx - 8} ${by + L} V${by - 8} H${bx + L}`} /><path d={`M${bx + bw + 8 - L} ${by - 8} H${bx + bw + 8} V${by + L}`} />
                  <path d={`M${bx - 8} ${by + bh - L} V${by + bh + 8} H${bx + L}`} /><path d={`M${bx + bw + 8 - L} ${by + bh + 8} H${bx + bw + 8} V${by + bh - L}`} />
                </g>
              ) : null;
            })()}
            {p.tag && (() => {
              const [bx, by] = p.bbox, f = at(t, 4.8 + 0.3 * (i === 0 ? 0 : i === 2 ? 1 : 2), 0.3) * (1 - at(t, SNAP(i), 0.3));
              return f > 0 ? <g opacity={f}><rect x={bx} y={by - 50} width={p.tag.length * 11 + 28} height={32} rx={6} fill={C.signal} /><text x={bx + 14} y={by - 28} fontFamily={MONO} fontSize={17} letterSpacing="0.06em" fill={C.onAccent}>{p.tag}</text></g> : null;
            })()}
          </g>
        ))}

        {/* the full stop: the sign-off */}
        <rect x={stopX} y={stopY} width={22} height={22} fill={C.signal} opacity={t >= 13.1 ? 1 : 0} transform={`translate(${stopX + 11} ${stopY + 11}) scale(${1 + (1 - stopIn) * 0.3}) translate(${-stopX - 11} ${-stopY - 11})`} />
        {sq > 0 && <rect x={sqX} y={sqY} width={22} height={22} fill={C.signal} opacity={sq} />}

        {/* marquee */}
        {marquee > 0 && <rect x={30} y={150} width={1020 * marquee} height={860 * marquee} fill="none" stroke={C.bone} strokeWidth={1.5} strokeDasharray="6 6" opacity={0.8} />}

        {/* status and counter */}
        <g>
          <rect x={60} y={78} width={5} height={5} fill={C.signal} />
          <text x={76} y={88} fontFamily={MONO} fontSize={22} letterSpacing="0.06em" fill={C.ash} opacity={stat(0.5, 3.6)}>AI DRAFT</text>
          <text x={76} y={88} fontFamily={MONO} fontSize={22} letterSpacing="0.06em" fill={C.bone} opacity={stat(3.8, 6.4)}>THE GRID FOUND 3 BREAKS</text>
          <text x={76} y={88} fontFamily={MONO} fontSize={22} letterSpacing="0.06em" fill={C.bone} opacity={stat(6.6, 11.8)}>SNAPPING TO THE DOTS</text>
          <text x={76} y={88} fontFamily={MONO} fontSize={22} letterSpacing="0.06em" fill={C.bone} opacity={at(t, 12.0, 0.4)}>YOURS TO SIGN OFF</text>
        </g>
        <g opacity={at(t, 3.8, 0.4) * (1 - at(t, 13.7, 0.4))}>
          <text x={1020} y={88} textAnchor="end" fontFamily={MONO} fontSize={22} letterSpacing="0.06em" fill={C.ash}>ON THE DOTS <tspan fill={C.bone}>{landed} / 6</tspan></text>
        </g>
        <g opacity={at(t, 13.9, 0.4)}>
          <circle cx={806} cy={81} r={6 + Math.sin(t * 6) * 0.8} fill={C.signal} />
          <text x={1020} y={88} textAnchor="end" fontFamily={MONO} fontSize={22} letterSpacing="0.06em" fill={C.bone}>LIVE IN 5 DAYS</text>
        </g>
        <g opacity={at(t, 14.2, 0.5)}><rect x={60} y={1231} width={5} height={5} fill={C.signal} /><text x={76} y={1241} fontFamily={MONO} fontSize={20} letterSpacing="0.06em" fill={C.ash}>AI-ASSISTED, BUILT ON BRAND</text></g>
        <g opacity={cursorO}><Cursor x={cx} y={cy} down={down} /></g>
      </svg>
      {[0.8, 3.8, 6.6, ...PIECES.map((_, i) => SNAP(i) + 0.5), 13.1].map((a, n) => <Sequence key={n} from={Math.round(a * 60)}><Audio src={staticFile('sfx/mixkit-3124.wav')} volume={0.25} /></Sequence>)}
    </AbsoluteFill>
  );
};
