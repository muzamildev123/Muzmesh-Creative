// Intro scene "brand being built" (12 s, 60 fps), Brand v2. A brand board is drawn on the design canvas, then colour,
// typography, text sizes, logo and illustration are made one by one while the camera moves between them. Draft.
import React from 'react';
import { AbsoluteFill, Audio, Easing, Sequence, interpolate, staticFile, useCurrentFrame } from 'remotion';
import { getBoundingBox } from '@remotion/paths';
import '@fontsource-variable/inter-tight';
import '@fontsource-variable/jetbrains-mono';
import { WORDMARK_D } from './wordmark';

const C = { black: '#000000', raise: '#0E0E10', card: '#141418', graphite: '#2C2C35', bone: '#F4F4F1', ash: '#77777C', signal: '#F2580F', onAccent: '#0E0E10' };
const MONO = '"JetBrains Mono Variable", monospace';
const SANS = '"Inter Tight Variable", sans-serif';
const SLOW = 1.5; // same unhurried pace as the brief scene
const k = { extrapolateLeft: 'clamp', extrapolateRight: 'clamp' } as const;
const move = Easing.bezier(0.45, 0, 0.2, 1);
const soft = Easing.bezier(0.33, 1, 0.68, 1);
const at = (t: number, s: number, d: number, e = soft) => interpolate(t, [s, s + d], [0, 1], { ...k, easing: e });

const B = getBoundingBox(WORDMARK_D);
const BOARD = { x: 60, y: 220, w: 960, h: 920 };
const Q = [{ x: 90, y: 250 }, { x: 555, y: 250 }, { x: 90, y: 695 }, { x: 555, y: 695 }]; // tiles 435 x 415
const TW = 435, TH = 415;
const SW = [{ w: 100, c: C.black, hex: '#000000', n: 'BLACK' }, { w: 100, c: C.bone, hex: '#F4F4F1', n: 'BONE' }, { w: 72, c: C.ash, hex: '#77777C', n: 'ASH' }, { w: 52, c: C.signal, hex: '#F2580F', n: 'SIGNAL' }];
const swX = (i: number) => Q[0].x + 24 + SW.slice(0, i).reduce((a, s) => a + s.w + 10, 0);
const SIZES = [96, 64, 48, 32];
const sizeX = [24, 156, 252, 329];
const BASE3 = Q[2].y + 250;
const WM = 330, s = WM / (B.x2 - B.x1), mH = 1118 * s, STOP = mH * 0.27;
const WX = Q[3].x + 24, WB = Q[3].y + 120;
const ARC = [[Q[3].x + 30, Q[3].y + 345], [Q[3].x + 150, Q[3].y + 205], [Q[3].x + 300, Q[3].y + 185], [Q[3].x + 405, Q[3].y + 265]];
const bez = (u: number) => {
  const m = 1 - u;
  return [0, 1].map((i) => m * m * m * ARC[0][i] + 3 * m * m * u * ARC[1][i] + 3 * m * u * u * ARC[2][i] + u * u * u * ARC[3][i]);
};
const ARC_D = `M${ARC[0]} C${ARC[1]} ${ARC[2]} ${ARC[3]}`;

const Label: React.FC<{ x: number; y: number; text: string; o?: number }> = ({ x, y, text, o = 1 }) => (
  <g opacity={o}><rect x={x} y={y - 12} width={5} height={5} fill={C.signal} /><text x={x + 16} y={y} fontFamily={MONO} fontSize={18} letterSpacing="0.06em" fill={C.ash}>{text}</text></g>
);
const Handles: React.FC<{ x: number; y: number; w: number; h: number; o: number; z: number }> = ({ x, y, w, h, o, z }) => (
  <g opacity={o}>
    <rect x={x} y={y} width={w} height={h} fill="none" stroke={C.signal} strokeWidth={1.5 / z} />
    {[[0, 0], [1, 0], [0, 1], [1, 1]].map(([a, b]) => <rect key={`${a}${b}`} x={x + a * w - 5 / z} y={y + b * h - 5 / z} width={10 / z} height={10 / z} fill={C.bone} stroke={C.signal} strokeWidth={1.5 / z} />)}
  </g>
);
const Cursor: React.FC<{ x: number; y: number; down: boolean }> = ({ x, y, down }) => (
  <g transform={`translate(${x} ${y}) scale(${down ? 1.35 : 1.5})`}>
    <path d="M0 0 L0 22 L6 17 L10 26 L14 24 L10 15 L18 15 Z" fill={C.bone} stroke={C.black} strokeWidth={1.4} strokeLinejoin="round" />
    <g transform="translate(14 26)"><rect width={96} height={26} rx={6} fill={C.signal} /><text x={48} y={18} textAnchor="middle" fontFamily={MONO} fontSize={14} fill={C.onAccent}>muzmesh</text></g>
  </g>
);
const Toolbar: React.FC<{ tool: number; o: number }> = ({ tool, o }) => (
  <g transform="translate(374 1200)" opacity={o}>
    <rect width={332} height={64} rx={32} fill={C.card} stroke={C.graphite} />
    {[0, 1, 2, 3].map((i) => (
      <g key={i} transform={`translate(${14 + i * 78} 8)`}>
        <rect width={64} height={48} rx={24} fill={tool === i ? C.bone : 'none'} />
        <g transform="translate(22 14)" fill="none" stroke={tool === i ? C.black : C.bone} strokeWidth={2.2} strokeLinejoin="round" strokeLinecap="round">
          {i === 0 && <path d="M2 2 L2 18 L7 14 L10 21 L13 19.5 L10 13 L17 13 Z" />}
          {i === 1 && <path d="M10 1 L18 10 L10 19 L2 10 Z M10 9 L10 11" />}
          {i === 2 && <rect x={2} y={3} width={16} height={14} rx={2} />}
          {i === 3 && <path d="M3 3 H17 M10 3 V19" />}
        </g>
      </g>
    ))}
  </g>
);

// cursor keyframes in canvas coordinates
const KF: [number, number, number][] = [[0.1, 20, 200], [0.35, 60, 220], [1.0, 1020, 1140], [1.75, swX(0) + 100, Q[0].y + 70]];
SW.forEach((w, i) => { const ts = 1.95 + 0.35 * i, xr = swX(i) + w.w; KF.push([ts, xr, Q[0].y + 70], [ts + 0.25, xr, Q[0].y + 300]); });
KF.push([3.5, 520, 650], [4.55, Q[1].x + 24, Q[1].y + 110], [5.25, Q[1].x + 24 + 290, Q[1].y + 240], [5.7, Q[1].x + 285, Q[1].y + 335]);
SIZES.forEach((fs, i) => {
  const ts = 6.95 + 0.33 * i, x = Q[2].x + sizeX[i], w = fs * 1.15;
  KF.push([ts, x + w * 0.35, BASE3 - 0.8 * fs * 0.35], [ts + 0.3, x + w, BASE3 - 0.8 * fs]);
});
KF.push([8.5, 480, 1060], [9.35, WX, WB - mH - 10], [10.1, WX + WM, WB - mH / 2]);
[0, 0.25, 0.5, 0.75, 1].forEach((u) => { const p = bez(u); KF.push([10.2 + 0.7 * u, p[0], p[1]]); });
KF.push([11.3, 1000, 1100]);

export const Brand: React.FC = () => {
  const t = useCurrentFrame() / 60 / SLOW;
  // camera: whole board, then each tile, then back out
  const CT = [0, 1.1, 1.8, 3.6, 4.3, 6.0, 6.7, 8.4, 9.1, 10.9, 11.8];
  const cx = interpolate(t, CT, [540, 540, 307, 307, 772, 772, 307, 307, 772, 772, 540], { ...k, easing: move });
  const cy = interpolate(t, CT, [675, 675, 457, 457, 457, 457, 902, 902, 902, 902, 680], { ...k, easing: move });
  const z = interpolate(t, CT, [1, 1, 1.85, 1.85, 1.85, 1.85, 1.85, 1.85, 1.85, 1.85, 1], { ...k, easing: move });
  const W2S = (x: number, y: number) => ({ x: 540 + (x - cx) * z, y: 675 + (y - cy) * z });
  const cur = W2S(interpolate(t, KF.map((a) => a[0]), KF.map((a) => a[1]), { ...k, easing: move }), interpolate(t, KF.map((a) => a[0]), KF.map((a) => a[2]), { ...k, easing: move }));
  const cursorO = at(t, 0.1, 0.3) * (1 - at(t, 11.0, 0.4));
  const press = [0.35, 1.95, 2.3, 2.65, 3.0, 4.55, 6.95, 7.28, 7.61, 7.94, 9.35, 10.2];
  const down = (t >= 0.35 && t < 1.0) || press.some((p) => t >= p && t < p + 0.25);
  const tool = t < 4.3 ? 2 : t < 9.1 ? 3 : t < 10.95 ? 1 : 0;

  const p = at(t, 0.35, 0.65, move);
  const tile = (i: number) => at(t, 0.9 + i * 0.12, 0.5);
  const lab = (t0: number) => at(t, t0, 0.4);

  // type tile
  const aaReveal = at(t, 4.55, 0.7, move);
  const q2 = Q[1];
  // logo + illustration
  const draw = at(t, 9.35, 0.8, move), fill = at(t, 10.0, 0.4), stop = at(t, 10.2, 0.35, move);
  const arc = at(t, 10.2, 0.7, move), arcAnch = arc > 0 ? 1 - at(t, 10.95, 0.3) : 0;

  return (
    <AbsoluteFill style={{ background: C.black }}>
      <AbsoluteFill style={{ backgroundImage: `radial-gradient(${C.graphite} ${1.6 * z}px, transparent ${1.7 * z}px)`, backgroundSize: `${48 * z}px ${48 * z}px`, backgroundPosition: `${540 + (12 - cx) * z}px ${675 + (3 - cy) * z}px` }} />
      <svg width={1080} height={1350} style={{ position: 'absolute', inset: 0 }}>
        <g transform={`translate(540 675) scale(${z}) translate(${-cx} ${-cy})`}>
          {/* the board */}
          <rect x={BOARD.x} y={BOARD.y} width={BOARD.w * p} height={BOARD.h * p} rx={24} fill={C.card} fillOpacity={at(t, 0.9, 0.4)} stroke={t < 1.2 ? C.signal : C.graphite} strokeWidth={1.5 / z} />
          <g opacity={at(t, 1.0, 0.4)}><Label x={BOARD.x} y={BOARD.y - 22} text="BRAND BOARD" /></g>
          {Q.map((q, i) => <rect key={i} x={q.x} y={q.y} width={TW} height={TH} rx={18} fill={C.raise} stroke={C.graphite} strokeWidth={1 / z} opacity={tile(i)} />)}
          {[[0, 0], [1, 0], [0, 1], [1, 1]].map(([a, b]) => <rect key={`${a}${b}`} x={BOARD.x + a * BOARD.w * p - 6 / z} y={BOARD.y + b * BOARD.h * p - 6 / z} width={12 / z} height={12 / z} fill={C.bone} stroke={C.signal} strokeWidth={1.5 / z} opacity={at(t, 0.4, 0.2) * (1 - at(t, 1.1, 0.4))} />)}

          {/* 1 colour */}
          <Label x={Q[0].x + 24} y={Q[0].y + 40} text="COLOUR" o={lab(1.5)} />
          {SW.map((w, i) => {
            const ts = 1.95 + 0.35 * i, g = at(t, ts, 0.25, move), x = swX(i), top = Q[0].y + 70, ho = at(t, ts + 0.3, 0.25);
            return g > 0 ? (
              <g key={w.hex}>
                <rect x={x} y={top} width={w.w} height={230 * g} rx={10} fill={w.c} stroke={w.c === C.black ? C.graphite : 'none'} strokeWidth={1.2 / z} />
                <g opacity={ho}><text x={x} y={top + 262} fontFamily={MONO} fontSize={13} fill={C.bone}>{w.hex}</text><text x={x} y={top + 284} fontFamily={MONO} fontSize={12} letterSpacing="0.06em" fill={C.ash}>{w.n}</text></g>
              </g>
            ) : null;
          })}

          {/* 2 typography */}
          <Label x={q2.x + 24} y={q2.y + 40} text="TYPOGRAPHY" o={lab(4.3)} />
          <clipPath id="aa"><rect x={q2.x + 14} y={q2.y + 60} width={320 * aaReveal} height={220} /></clipPath>
          <text x={q2.x + 24} y={q2.y + 250} fontFamily={SANS} fontWeight={600} fontSize={240} letterSpacing="-0.045em" fill={C.bone} clipPath="url(#aa)">Aa</text>
          {aaReveal > 0 && aaReveal < 1 && <rect x={q2.x + 24 + 320 * aaReveal - 2} y={q2.y + 90} width={3} height={170} fill={C.signal} />}
          <g opacity={at(t, 5.3, 0.4)}><text x={q2.x + 24} y={q2.y + 292} fontFamily={MONO} fontSize={16} letterSpacing="0.06em" fill={C.ash}>INTER TIGHT</text></g>
          {[['Regular', 400, 24], ['Medium', 500, 140], ['Semibold', 600, 262]].map(([w, wt, dx], i) => (
            <text key={String(w)} x={q2.x + Number(dx)} y={q2.y + 344 + (1 - at(t, 5.45 + i * 0.12, 0.4)) * 10} opacity={at(t, 5.45 + i * 0.12, 0.4)} fontFamily={SANS} fontWeight={Number(wt)} fontSize={30} fill={C.bone}>{w}</text>
          ))}
          <g opacity={at(t, 5.75, 0.4)}><text x={q2.x + 24} y={q2.y + 388} fontFamily={MONO} fontSize={15} letterSpacing="0.06em" fill={C.ash}>JETBRAINS MONO FOR LABELS</text></g>

          {/* 3 text sizes */}
          <Label x={Q[2].x + 24} y={Q[2].y + 40} text="TEXT SIZES" o={lab(6.7)} />
          <line x1={Q[2].x + 24} x2={Q[2].x + 24 + 387 * at(t, 6.75, 0.5)} y1={BASE3} y2={BASE3} stroke={C.signal} strokeWidth={1 / z} opacity={0.5} />
          {SIZES.map((fs, i) => {
            const ts = 6.95 + 0.33 * i, g = at(t, ts, 0.3, move), sc = 0.35 + 0.65 * g, x = Q[2].x + sizeX[i], w = fs * 1.15;
            const sel = at(t, ts, 0.08) * (1 - at(t, ts + 0.45, 0.2));
            return g > 0 ? (
              <g key={fs}>
                <text x={x} y={BASE3} fontFamily={SANS} fontWeight={600} fontSize={fs * sc} letterSpacing="-0.035em" fill={C.bone}>Ag</text>
                <Handles x={x - 6} y={BASE3 - 0.8 * fs * sc - 6} w={w * sc + 12} h={fs * sc + 12} o={sel} z={z} />
                <g opacity={at(t, ts + 0.3, 0.3)}><text x={x} y={BASE3 + 40} fontFamily={MONO} fontSize={16} fill={C.bone}>{fs}</text></g>
              </g>
            ) : null;
          })}
          <g opacity={at(t, 8.0, 0.4)}><text x={Q[2].x + 24} y={Q[2].y + 372} fontFamily={MONO} fontSize={14} letterSpacing="0.06em" fill={C.ash}>TRACKING TIGHTENS AS TYPE GROWS</text></g>

          {/* 4 logo + illustration */}
          <Label x={Q[3].x + 24} y={Q[3].y + 40} text="LOGO + ILLUSTRATION" o={lab(9.1)} />
          <g transform={`translate(${WX - B.x1 * s} ${WB}) scale(${s})`}>
            <path d={WORDMARK_D} fill={C.bone} opacity={fill} />
            <path d={WORDMARK_D} fill="none" stroke={C.bone} strokeWidth={1.6} vectorEffect="non-scaling-stroke" pathLength={1} strokeDasharray="1 1" strokeDashoffset={1 - draw} opacity={1 - fill} />
          </g>
          {stop > 0 && <rect x={WX + WM + 9} y={WB - STOP - (1 - stop) * 14} width={STOP} height={STOP} fill={C.signal} opacity={stop} />}
          <g opacity={at(t, 9.8, 0.4) * (1 - at(t, 10.7, 0.3))}><Handles x={WX - 8} y={WB - mH - 8} w={WM + STOP + 25} h={mH + 16} o={1} z={z} /></g>
          <line x1={ARC[0][0]} x2={ARC[3][0]} y1={ARC[0][1] + 28} y2={ARC[0][1] + 28} stroke={C.graphite} strokeWidth={2 / z} strokeDasharray="2 10" strokeLinecap="round" opacity={at(t, 10.1, 0.5)} />
          <path d={ARC_D} fill="none" stroke={C.bone} strokeWidth={2.5 / z} strokeLinecap="round" pathLength={1} strokeDasharray="1 1" strokeDashoffset={1 - arc} />
          {arcAnch > 0 && [ARC[0], ARC[3]].map((a, i) => <rect key={i} x={a[0] - 6 / z} y={a[1] - 6 / z} width={12 / z} height={12 / z} fill={C.black} stroke={C.signal} strokeWidth={2 / z} opacity={arcAnch * (i === 0 ? 1 : at(t, 10.85, 0.1))} />)}
          <rect x={ARC[3][0] - 7} y={ARC[3][1] - 7} width={14} height={14} fill={C.signal} opacity={at(t, 10.95, 0.35)} />
        </g>
        <Toolbar tool={tool} o={at(t, 0.2, 0.5) * (1 - at(t, 11.3, 0.4))} />
        <g opacity={cursorO}><Cursor x={cur.x} y={cur.y} down={down} /></g>
      </svg>
      {[0.35, 1.95, 2.65, 4.55, 6.95, 7.61, 9.35, 10.2].map((a) => <Sequence key={a} from={Math.round(a * 60 * SLOW)}><Audio src={staticFile('sfx/mixkit-3124.wav')} volume={0.35} /></Sequence>)}
    </AbsoluteFill>
  );
};
