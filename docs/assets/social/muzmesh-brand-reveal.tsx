// MuzMesh brand reveal sample (Brand v2). Plain Remotion + brand tokens. 1080x1350, 12 s @ 30 fps.
import React from 'react';
import { AbsoluteFill, Easing, Sequence, interpolate, staticFile, useCurrentFrame, useVideoConfig } from 'remotion';
import { Audio } from '@remotion/media';
import { TransitionSeries, springTiming } from '@remotion/transitions';
import { slide } from '@remotion/transitions/slide';
import '@fontsource-variable/inter-tight';
import '@fontsource-variable/jetbrains-mono';

const C = { black: '#000000', bone: '#F4F4F1', ash: '#77777C', graphite: '#2C2C35', raise: '#141418', signal: '#F2580F', onAccent: '#0E0E10' };
const SANS = '"Inter Tight Variable", "Inter Tight", sans-serif';
const MONO = '"JetBrains Mono Variable", "JetBrains Mono", monospace';
const out = Easing.bezier(0.16, 1, 0.3, 1);
const inOut = Easing.bezier(0.65, 0, 0.35, 1);

const TR = 14;
const D = { grid: 125, swatch: 118, type: 108, close: 63 } as const;
const T = { grid: 0, swatch: D.grid - TR, type: D.grid + D.swatch - 2 * TR, end: D.grid + D.swatch + D.type - 3 * TR, total: D.grid + D.swatch + D.type + D.close - 3 * TR } as const;
export const JOINS: { at: number; len: number }[] = [];
export const LOCKUP = T.end;

const p = (f: number, s: number, d: number, e = out) => interpolate(f, [s, s + d], [0, 1], { extrapolateLeft: 'clamp', extrapolateRight: 'clamp', easing: e });

// Dotted workbench ground
const Ground: React.FC = () => {
  const f = useCurrentFrame();
  return (
    <AbsoluteFill style={{ background: C.black }}>
      <AbsoluteFill style={{ backgroundImage: `radial-gradient(${C.graphite} 1.5px, transparent 1.6px)`, backgroundSize: '54px 54px', backgroundPosition: `${-f * 0.35}px ${-f * 0.2}px`, opacity: 0.55 }} />
    </AbsoluteFill>
  );
};

const Label: React.FC<{ text: string; style?: React.CSSProperties }> = ({ text, style }) => (
  <div style={{ display: 'flex', alignItems: 'center', gap: 14, fontFamily: MONO, fontSize: 24, letterSpacing: '0.06em', color: C.ash, textTransform: 'uppercase', ...style }}>
    <span style={{ width: 5, height: 5, background: C.signal, display: 'inline-block' }} />
    {text}
  </div>
);

// A drawn line (SVG, dash offset)
const Ln: React.FC<{ x1: number; y1: number; x2: number; y2: number; pr: number; o?: number; w?: number; dash?: string }> = ({ x1, y1, x2, y2, pr, o = 0.5, w = 1.5, dash }) => {
  const len = Math.hypot(x2 - x1, y2 - y1);
  return <line x1={x1} y1={y1} x2={x2} y2={y2} stroke={C.ash} strokeOpacity={o} strokeWidth={w} strokeDasharray={dash ?? `${len}`} strokeDashoffset={dash ? 0 : len * (1 - pr)} style={dash ? { clipPath: `inset(0 ${100 - pr * 100}% 0 0)` } : undefined} />;
};

const Wordmark: React.FC<{ w: number; reveal: number }> = ({ w, reveal }) => (
  <img src={staticFile('brand/muzmesh-wordmark-light.svg')} style={{ width: w, display: 'block', clipPath: `inset(0 ${100 - reveal * 100}% 0 0)` }} />
);

const WM_W = 840;
const WM_H = WM_W / (9007 / 1512);
const CX = 540;
const CY = 640;

const Grid: React.FC = () => {
  const f = useCurrentFrame();
  const g = (s: number, d = 26) => p(f, s, d);
  const x0 = CX - WM_W / 2, x1 = CX + WM_W / 2;
  const top = CY - WM_H / 2, bot = CY + WM_H / 2;
  const xh = top + WM_H * 0.26; // x-height line (approx)
  const reveal = p(f, 40, 34, inOut);
  const exit = 0;
  return (
    <AbsoluteFill style={{ opacity: 1 - exit, transform: `translateY(${-exit * 60}px)` }}>
      <svg width={1080} height={1350} style={{ position: 'absolute', inset: 0 }}>
        <Ln x1={0} y1={top} x2={1080} y2={top} pr={g(0)} />
        <Ln x1={0} y1={xh} x2={1080} y2={xh} pr={g(4)} o={0.3} dash="6 10" />
        <Ln x1={0} y1={bot} x2={1080} y2={bot} pr={g(8)} />
        <Ln x1={x0} y1={0} x2={x0} y2={1350} pr={g(12)} />
        <Ln x1={x1} y1={0} x2={x1} y2={1350} pr={g(16)} />
        <Ln x1={x0} y1={top} x2={x1} y2={bot} pr={g(20, 34)} o={0.28} />
        <Ln x1={x0} y1={bot} x2={x1} y2={top} pr={g(24, 34)} o={0.28} />
        <circle cx={CX} cy={CY} r={WM_H * 1.25} fill="none" stroke={C.ash} strokeOpacity={0.35} strokeWidth={1.5} strokeDasharray={`${2 * Math.PI * WM_H * 1.25}`} strokeDashoffset={2 * Math.PI * WM_H * 1.25 * (1 - g(14, 40))} />
        {[x0, x1].flatMap((x) => [top, bot].map((y) => <rect key={`${x}${y}`} x={x - 5} y={y - 5} width={10} height={10} fill="none" stroke={C.bone} strokeOpacity={0.8 * g(30, 10)} />))}
      </svg>
      <div style={{ position: 'absolute', left: x0, top }}>
        <Wordmark w={WM_W} reveal={reveal} />
      </div>
      <Label text="Brand v2" style={{ position: 'absolute', left: x0, top: top - 70, opacity: g(36, 14) }} />
      <Label text="Wordmark" style={{ position: 'absolute', right: x0, top: bot + 40, opacity: g(60, 14) }} />
    </AbsoluteFill>
  );
};

const SW = [
  { name: 'Black', hex: '#000000', fill: '#000000', border: true, w: 1 },
  { name: 'Bone', hex: '#F4F4F1', fill: C.bone, w: 1.6 },
  { name: 'Ash', hex: '#77777C', fill: C.ash, w: 1 },
  { name: 'Signal', hex: '#F2580F', fill: C.signal, w: 0.42 },
];

const Swatches: React.FC = () => {
  const f = useCurrentFrame();
  const exit = 0;
  const total = SW.reduce((a, s) => a + s.w, 0);
  const H = 760, W = 900, gap = 10;
  let x = 90;
  return (
    <AbsoluteFill style={{ opacity: 1 - exit, transform: `translateY(${-exit * 60}px)` }}>
      <Label text="Colour" style={{ position: 'absolute', left: 90, top: 200, opacity: p(f, 6, 14) }} />
      <div style={{ position: 'absolute', left: 90, top: 250, fontFamily: SANS, fontWeight: 500, fontSize: 78, letterSpacing: '-0.035em', lineHeight: 1.02, color: C.ash, opacity: p(f, 10, 20) }}>
        Black first. <span style={{ color: C.bone }}>Orange once.</span>
      </div>
      {SW.map((s, i) => {
        const w = ((W - gap * (SW.length - 1)) * s.w) / total;
        const left = x;
        x += w + gap;
        const pr = p(f, 14 + i * 7, 30);
        return (
          <div key={s.name} style={{ position: 'absolute', left, top: 480 + H * (1 - pr) * 0.0, width: w, height: H * pr * (s.name === 'Signal' ? 0.4 : 1), background: s.fill, border: s.border ? `1.5px solid ${C.graphite}` : undefined, overflow: 'hidden', boxSizing: 'border-box' }}>
            <div style={{ position: 'absolute', left: 18, bottom: 22, opacity: p(f, 40 + i * 7, 14), color: s.fill === C.bone || s.fill === C.signal ? C.onAccent : C.bone, fontFamily: MONO, fontSize: 22, letterSpacing: '0.06em', textTransform: 'uppercase', transform: 'rotate(-90deg)', transformOrigin: 'left bottom', whiteSpace: 'nowrap', marginBottom: -2, marginLeft: 22 }}>
              {s.name} · {s.hex}
            </div>
          </div>
        );
      })}
    </AbsoluteFill>
  );
};

const WEIGHTS = [400, 500, 600];

const Specimen: React.FC = () => {
  const f = useCurrentFrame();
  const exit = 0;
  return (
    <AbsoluteFill style={{ opacity: 1 - exit, transform: `translateY(${-exit * 60}px)` }}>
      <Label text="Type" style={{ position: 'absolute', left: 90, top: 200, opacity: p(f, 4, 14) }} />
      <div style={{ position: 'absolute', left: 80, top: 250, fontFamily: SANS, fontWeight: 500, fontSize: 520, letterSpacing: '-0.045em', lineHeight: 0.9, color: C.bone, transform: `translateY(${(1 - p(f, 0, 30)) * 120}px)`, opacity: p(f, 0, 18) }}>
        Aa
      </div>
      <div style={{ position: 'absolute', right: 90, top: 330, display: 'flex', flexDirection: 'column', gap: 26 }}>
        {WEIGHTS.map((w, i) => (
          <div key={w} style={{ display: 'flex', alignItems: 'baseline', justifyContent: 'flex-end', gap: 22, opacity: p(f, 14 + i * 6, 16), transform: `translateX(${(1 - p(f, 14 + i * 6, 22)) * 40}px)` }}>
            <span style={{ fontFamily: MONO, fontSize: 20, color: C.ash, letterSpacing: '0.06em' }}>{w}</span>
            <span style={{ fontFamily: SANS, fontWeight: w, fontSize: 70, color: C.bone, letterSpacing: '-0.035em' }}>Aa</span>
          </div>
        ))}
      </div>
      <div style={{ position: 'absolute', left: 90, top: 880, width: 900, fontFamily: SANS, fontWeight: 500, fontSize: 96, letterSpacing: '-0.045em', lineHeight: 1.02, color: C.ash }}>
        <div style={{ opacity: p(f, 30, 18), transform: `translateY(${(1 - p(f, 30, 24)) * 30}px)` }}>Small team.</div>
        <div style={{ color: C.bone, opacity: p(f, 42, 18), transform: `translateY(${(1 - p(f, 42, 24)) * 30}px)` }}>Sharp work.</div>
      </div>
      <Label text="Inter Tight · JetBrains Mono" style={{ position: 'absolute', left: 90, top: 1190, opacity: p(f, 56, 14) }} />
    </AbsoluteFill>
  );
};

const Close: React.FC = () => {
  const f = useCurrentFrame();
  const fade = interpolate(f, [43, 63], [1, 0], { extrapolateLeft: 'clamp', extrapolateRight: 'clamp' });
  const dot = 0.55 + 0.45 * Math.sin((f / 30) * Math.PI * 2);
  return (
    <AbsoluteFill style={{ opacity: fade }}>
      <div style={{ position: 'absolute', left: 540 - 380, top: CY - 60 + (1 - p(f, 0, 30)) * 40, opacity: p(f, 0, 16) }}>
        <Wordmark w={760} reveal={p(f, 0, 26, inOut)} />
      </div>
      <div style={{ position: 'absolute', left: 0, right: 0, top: CY + 120, display: 'flex', justifyContent: 'center', opacity: p(f, 24, 16), fontFamily: MONO, fontSize: 26, letterSpacing: '0.06em', color: C.ash, textTransform: 'uppercase', gap: 14, alignItems: 'center' }}>
        <span style={{ width: 10, height: 10, borderRadius: 10, background: C.signal, opacity: dot }} />
        Launch Kit · live in 5 days
      </div>
    </AbsoluteFill>
  );
};

export const Film: React.FC = () => {
  const f = useCurrentFrame();
  const { fps } = useVideoConfig();
  const vol = interpolate(f, [0, 20, T.total - 45, T.total], [0, 0.8, 0.8, 0], { extrapolateLeft: 'clamp', extrapolateRight: 'clamp' });
  const tr = <TransitionSeries.Transition presentation={slide({ direction: 'from-bottom' })} timing={springTiming({ config: { damping: 200 }, durationInFrames: TR })} />;
  return (
    <AbsoluteFill>
      <Ground />
      <TransitionSeries>
        <TransitionSeries.Sequence durationInFrames={D.grid}><Grid /></TransitionSeries.Sequence>
        {tr}
        <TransitionSeries.Sequence durationInFrames={D.swatch}><Swatches /></TransitionSeries.Sequence>
        {tr}
        <TransitionSeries.Sequence durationInFrames={D.type}><Specimen /></TransitionSeries.Sequence>
        {tr}
        <TransitionSeries.Sequence durationInFrames={D.close}><Close /></TransitionSeries.Sequence>
      </TransitionSeries>
      <Audio src={staticFile('music/bed.mp3')} trimBefore={Math.round(1.91 * fps)} volume={() => vol} />
      <Sequence from={40}><Audio src={staticFile('sfx/mixkit-3124.wav')} volume={0.5} /></Sequence>
      <Sequence from={T.swatch}><Audio src={staticFile('sfx/mixkit-3124.wav')} volume={0.4} /></Sequence>
      <Sequence from={T.type}><Audio src={staticFile('sfx/mixkit-3124.wav')} volume={0.4} /></Sequence>
      <Sequence from={T.end + 2}><Audio src={staticFile('sfx/mixkit-2070.wav')} volume={0.5} /></Sequence>
    </AbsoluteFill>
  );
};

export const duration = T.total;
