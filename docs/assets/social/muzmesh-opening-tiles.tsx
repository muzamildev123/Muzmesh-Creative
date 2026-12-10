// New opening (0-5 s), Brand v2: a slab splits into three tiles (brand, page, five days), the tiles fold into one
// orange square, which sweeps across as a cursor and decodes the wordmark. Draft.
import React from 'react';
import { AbsoluteFill, Audio, Easing, Sequence, interpolate, random, spring, staticFile, useCurrentFrame, useVideoConfig } from 'remotion';
import '@fontsource-variable/inter-tight';
import '@fontsource-variable/jetbrains-mono';

const C = { black: '#000000', raise: '#141418', graphite: '#2C2C35', bone: '#F4F4F1', ash: '#77777C', paper: '#F3F0E8', ink: '#1D1D1F', signal: '#F2580F' };
const SANS = '"Inter Tight Variable", sans-serif';
const MONO = '"JetBrains Mono Variable", monospace';
const k = { extrapolateLeft: 'clamp', extrapolateRight: 'clamp' } as const;
const out = Easing.bezier(0.16, 1, 0.3, 1);
const move = Easing.bezier(0.7, 0, 0.2, 1);
const at = (f: number, s: number, d: number, e = out) => interpolate(f, [s, s + d], [0, 1], { ...k, easing: e });

// A word that resolves letter by letter out of pixel blocks
const Decode: React.FC<{ text: string; start: number; color: string; size: number }> = ({ text, start, color, size }) => {
  const f = useCurrentFrame();
  return (
    <div style={{ display: 'flex', fontFamily: SANS, fontWeight: 500, fontSize: size, letterSpacing: '-0.035em', lineHeight: 1, color }}>
      {text.split('').map((ch, i) => {
        const done = start + 4 + i * 2;
        return (
          <span key={i} style={{ position: 'relative' }}>
            <span style={{ opacity: f >= done ? 1 : 0 }}>{ch}</span>
            {f >= start + i && f < done ? (
              <svg viewBox="0 0 3 4" preserveAspectRatio="none" style={{ position: 'absolute', left: '6%', top: '18%', width: '80%', height: '68%' }}>
                {Array.from({ length: 12 }, (_, n) => (random(`${text}${i}${n}${Math.floor(f / 2)}`) > 0.45 ? <rect key={n} x={n % 3} y={Math.floor(n / 3)} width={1.02} height={1.02} fill={color} /> : null))}
              </svg>
            ) : null}
          </span>
        );
      })}
    </div>
  );
};

const Label: React.FC<{ children: React.ReactNode; color?: string }> = ({ children, color = C.ash }) => (
  <div style={{ display: 'flex', alignItems: 'center', gap: 12, fontFamily: MONO, fontSize: 24, letterSpacing: '0.06em', textTransform: 'uppercase', color }}>
    <span style={{ width: 5, height: 5, background: C.signal }} />{children}
  </div>
);

// card: 840 x 1000, split into two tiles over one wide tile
const X = 120, Y = 175, W = 840, H = 1000, G = 16, TH = 470;
const TILES = [
  { x: X, y: Y, w: (W - G) / 2, h: TH },
  { x: X + (W + G) / 2, y: Y, w: (W - G) / 2, h: TH },
  { x: X, y: Y + TH + G, w: W, h: H - TH - G },
];

const Card: React.FC = () => {
  const f = useCurrentFrame();
  const { fps } = useVideoConfig();
  const drop = spring({ frame: f + 3, fps, config: { damping: 15, mass: 0.8 } });
  const split = at(f, 15, 16, move);
  const days = Math.min(5, 1 + Math.floor(interpolate(f, [38, 76], [0, 4.99], { ...k, easing: Easing.inOut(Easing.quad) })));
  const body = (i: number) => {
    const o = at(f, 26 + i * 5, 12);
    if (i === 0) return (
      <>
        <div style={{ fontFamily: SANS, fontWeight: 500, fontSize: 210, letterSpacing: '-0.045em', color: C.ink, lineHeight: 1, opacity: o, translate: `0px ${(1 - o) * 60}px`, marginTop: 56 }}>Aa</div>
        <div style={{ position: 'absolute', left: 36, bottom: 36 }}><Decode text="Brand." start={34} color={C.ink} size={78} /></div>
      </>
    );
    if (i === 1) return (
      <>
        <div style={{ marginTop: 44, display: 'flex', flexDirection: 'column', gap: 18 }}>
          {[1, 0.72, 0.9, 0.5].map((w, n) => <div key={n} style={{ height: n === 0 ? 86 : 22, width: `${w * 100 * at(f, 36 + n * 5, 16)}%`, background: n === 0 ? C.bone : C.graphite, borderRadius: 9 }} />)}
        </div>
        <div style={{ position: 'absolute', left: 36, bottom: 36 }}><Decode text="Page." start={46} color={C.bone} size={78} /></div>
      </>
    );
    return (
      <>
        <div style={{ position: 'absolute', right: 40, top: 26, fontFamily: SANS, fontWeight: 500, fontSize: 330, letterSpacing: '-0.045em', lineHeight: 1, color: C.bone, fontVariantNumeric: 'tabular-nums', opacity: o }}>{days}</div>
        <div style={{ position: 'absolute', left: 36, bottom: 110 }}><Decode text="Launch." start={58} color={C.bone} size={96} /></div>
        <div style={{ position: 'absolute', left: 36, right: 36, bottom: 44, display: 'flex', gap: 12 }}>
          {[1, 2, 3, 4, 5].map((n) => <div key={n} style={{ flex: 1, height: 14, background: days >= n && f >= 38 ? (n === 5 ? C.signal : C.bone) : C.graphite }} />)}
        </div>
      </>
    );
  };
  const names = ['Day 1', 'Day 3', 'Days to launch'];
  return (
    <AbsoluteFill>
      {TILES.map((t, i) => {
        // fold: every tile shrinks into the centre and turns into the orange square
        const fold = at(f, 84 + i * 2, 16, move);
        const gap = (1 - split) * G;
        const whole = { x: t.x + (i === 1 ? -gap : 0), y: t.y + (i === 2 ? -gap : 0), w: t.w + (i < 2 ? gap : 0), h: t.h };
        const x = interpolate(fold, [0, 1], [whole.x, 496]), y = interpolate(fold, [0, 1], [whole.y, 631]);
        const w = interpolate(fold, [0, 1], [whole.w, 88]), h = interpolate(fold, [0, 1], [whole.h, 88]);
        const base = i === 0 ? C.paper : C.raise;
        const paint = at(f, 18 + i * 3, 12);
        return (
          <div key={i} style={{ position: 'absolute', left: x, top: y + (1 - drop) * -260, width: w, height: h, borderRadius: 18 * split * (1 - fold), background: fold > 0.7 ? C.signal : C.raise, overflow: 'hidden', boxShadow: i === 0 || fold > 0 ? undefined : `inset 0 0 0 1px ${C.graphite}`, opacity: at(f, -2, 8) }}>
            {i === 0 && fold <= 0.7 ? <div style={{ position: 'absolute', inset: 0, background: base, clipPath: `inset(${(1 - paint) * 100}% 0 0 0)` }} /> : null}
            <div style={{ position: 'absolute', inset: 0, padding: 36, opacity: split * (1 - Math.min(1, fold * 3)) }}>
              <Label color={i === 0 ? C.ink : C.ash}>{names[i]}</Label>
              {body(i)}
            </div>
          </div>
        );
      })}
    </AbsoluteFill>
  );
};

const WM_W = 760, WM_H = WM_W / (9007 / 1512), LEFT = 134, TOP = 675 - WM_H / 2;

const Reveal: React.FC = () => {
  const f = useCurrentFrame(); // starts at 100
  const toStart = at(f, 0, 10, move);
  const sweep = at(f, 10, 24, move);
  const settle = at(f, 34, 10, move);
  const cx = sweep > 0 ? LEFT + sweep * (WM_W + 14) : interpolate(toStart, [0, 1], [496, LEFT - 14]);
  const stop = 26;
  const cw = settle > 0 ? interpolate(settle, [0, 1], [14, stop]) : interpolate(toStart, [0, 1], [88, 14]);
  const baseline = TOP + WM_H * (1490 / 1512);
  const ch = settle > 0 ? interpolate(settle, [0, 1], [WM_H + 40, stop]) : interpolate(toStart, [0, 1], [88, WM_H + 40]);
  const cy = settle > 0 ? interpolate(settle, [0, 1], [TOP - 20, baseline - stop]) : interpolate(toStart, [0, 1], [631, TOP - 20]);
  const label = at(f, 38, 10);
  return (
    <AbsoluteFill>
      <img src={staticFile('brand/muzmesh-wordmark-light.svg')} style={{ position: 'absolute', left: LEFT, top: TOP, width: WM_W, clipPath: `inset(-10px ${100 - sweep * 100}% -10px 0)` }} />
      <svg width={1080} height={1350} style={{ position: 'absolute', inset: 0 }}>
        {sweep > 0 && sweep < 1 ? Array.from({ length: 46 }, (_, n) => {
          const dx = 24 + random(`x${n}`) * 130, x = cx + dx, y = TOP + random(`y${n}${Math.floor(f / 2)}`) * (WM_H - 14);
          return x < LEFT + WM_W ? <rect key={n} x={Math.round(x / 14) * 14} y={Math.round(y / 14) * 14} width={12} height={12} fill={C.bone} opacity={(1 - dx / 170) * random(`o${n}${Math.floor(f / 2)}`)} /> : null;
        }) : null}
        <rect x={cx} y={cy} width={cw} height={ch} fill={C.signal} />
      </svg>
      <div style={{ position: 'absolute', left: 0, right: 0, top: TOP + WM_H + 56, display: 'flex', justifyContent: 'center', opacity: label, translate: `0px ${(1 - label) * 16}px` }}>
        <div style={{ fontFamily: MONO, fontSize: 30, letterSpacing: '0.06em', color: C.bone }}>CREATIVE · LIVE IN 5 DAYS</div>
      </div>
    </AbsoluteFill>
  );
};

export const Tiles: React.FC = () => {
  const f = useCurrentFrame();
  return (
    <AbsoluteFill style={{ background: C.black }}>
      <AbsoluteFill style={{ backgroundImage: `radial-gradient(${C.graphite} 1.5px, transparent 1.6px)`, backgroundSize: '54px 54px' }} />
      {f < 100 ? <Card /> : <Sequence from={100}><Reveal /></Sequence>}
      <Audio src={staticFile('music/bed.mp3')} startFrom={57} volume={(v) => interpolate(v, [0, 8, 130, 149], [0, 0.7, 0.7, 0], k)} />
      <Sequence from={15}><Audio src={staticFile('sfx/mixkit-3124.wav')} volume={0.5} /></Sequence>
      <Sequence from={76}><Audio src={staticFile('sfx/mixkit-3124.wav')} volume={0.5} /></Sequence>
      <Sequence from={134}><Audio src={staticFile('sfx/mixkit-2070.wav')} volume={0.45} /></Sequence>
    </AbsoluteFill>
  );
};
