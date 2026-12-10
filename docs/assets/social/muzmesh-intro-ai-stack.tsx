// Intro scene "the stack" (10 s, 60 fps), Brand v2. A line is typed, five models are added to a prompt, the prompt
// collapses into a hub, and thread lines branch out to the models and the tools that ship the work. Draft.
import React from 'react';
import { AbsoluteFill, Audio, Easing, Sequence, interpolate, staticFile, useCurrentFrame } from 'remotion';
import '@fontsource-variable/inter-tight';
import '@fontsource-variable/jetbrains-mono';

const C = { black: '#000000', raise: '#0E0E10', card: '#141418', graphite: '#2C2C35', bone: '#F4F4F1', ash: '#77777C', signal: '#F2580F', onAccent: '#0E0E10' };
const MONO = '"JetBrains Mono Variable", monospace';
const SANS = '"Inter Tight Variable", sans-serif';
const k = { extrapolateLeft: 'clamp', extrapolateRight: 'clamp' } as const;
const move = Easing.bezier(0.45, 0, 0.2, 1);
const soft = Easing.bezier(0.33, 1, 0.68, 1);
const at = (t: number, s: number, d: number, e = soft) => interpolate(t, [s, s + d], [0, 1], { ...k, easing: e });

const MODELS = ['Claude', 'GPT', 'Gemini', 'Grok', 'Higgsfield'];
const TOOLS = ['Vercel', 'Sanity', 'Supabase', 'GitHub', 'Figma'];
const ROW = (i: number) => 470 + 150 * i;
const PROMPT = 'Build a launch page for a local bakery';
const HEAD = [['We use ', C.ash], ['every model', C.bone], ['.', C.signal]] as const;
const HEAD_LEN = HEAD.reduce((a, h) => a + h[0].length, 0);
const LINE = 'rgba(119,119,124,0.55)';

const Card: React.FC<{ x: number; y: number; name: string; tag: string; o: number }> = ({ x, y, name, tag, o }) => (
  <g opacity={o} transform={`translate(${x + (1 - o) * 16} ${y})`}>
    <rect width={300} height={104} rx={22} fill={C.raise} stroke={C.graphite} />
    <rect x={20} y={24} width={56} height={56} rx={14} fill={C.graphite} />
    <text x={48} y={63} textAnchor="middle" fontFamily={SANS} fontWeight={600} fontSize={28} fill={C.bone}>{name[0]}</text>
    <text x={92} y={50} fontFamily={SANS} fontWeight={500} fontSize={32} letterSpacing="-0.02em" fill={C.bone}>{name}</text>
    <text x={92} y={78} fontFamily={MONO} fontSize={13} letterSpacing="0.06em" fill={C.ash}>{tag}</text>
  </g>
);
const Label: React.FC<{ x: number; y: number; text: string; o?: number }> = ({ x, y, text, o = 1 }) => (
  <g opacity={o}><rect x={x} y={y - 12} width={5} height={5} fill={C.signal} /><text x={x + 16} y={y} fontFamily={MONO} fontSize={18} letterSpacing="0.06em" fill={C.ash}>{text}</text></g>
);
const Cursor: React.FC<{ x: number; y: number; down: boolean }> = ({ x, y, down }) => (
  <g transform={`translate(${x} ${y}) scale(${down ? 1.35 : 1.5})`}>
    <path d="M0 0 L0 22 L6 17 L10 26 L14 24 L10 15 L18 15 Z" fill={C.bone} stroke={C.black} strokeWidth={1.4} strokeLinejoin="round" />
    <g transform="translate(14 26)"><rect width={96} height={26} rx={6} fill={C.signal} /><text x={48} y={18} textAnchor="middle" fontFamily={MONO} fontSize={14} fill={C.onAccent}>muzmesh</text></g>
  </g>
);

export const Stack: React.FC = () => {
  const t = useCurrentFrame() / 60;
  // headline: typed, then lifted to the top
  const typed = Math.round(interpolate(t, [0.4, 1.7], [0, HEAD_LEN], { ...k, easing: Easing.linear }));
  const lift = at(t, 2.2, 0.8, move);
  const headY = 560 + (96 - 560) * lift, headS = 1 - 0.36 * lift;
  const caretOn = t < 2.2 && Math.floor(t * 2.2) % 2 === 0 || (t >= 0.4 && t < 1.8);
  let shown = 0;

  // prompt pill -> hub
  const pillIn = at(t, 2.8, 0.6), collapse = at(t, 4.8, 0.7, move);
  const px = 60, py = 300 + (722 - 300) * collapse, pw = 960 + (96 - 960) * collapse, ph = 220 + (96 - 220) * collapse;
  const inner = (1 - at(t, 4.7, 0.3)) * pillIn;
  const chars = Math.round(interpolate(t, [3.0, 4.1], [0, PROMPT.length], { ...k, easing: Easing.linear }));

  // threads and cards
  const hubLine = at(t, 5.4, 0.4, move), trunk = at(t, 5.55, 0.6, move);
  const hubO = at(t, 5.3, 0.3);
  const cur = (() => {
    const T = [0, 4.0, 4.5, 4.62, 5.2, 5.6];
    return { x: interpolate(t, T, [1040, 1040, 960, 960, 1050, 1090], { ...k, easing: move }), y: interpolate(t, T, [700, 700, 480, 480, 520, 560], { ...k, easing: move }) };
  })();
  const cursorO = at(t, 3.9, 0.3) * (1 - at(t, 5.1, 0.4));

  return (
    <AbsoluteFill style={{ background: C.black }}>
      <AbsoluteFill style={{ opacity: at(t, 2.0, 0.8), backgroundImage: `radial-gradient(${C.graphite} 1.6px, transparent 1.7px)`, backgroundSize: '48px 48px', backgroundPosition: '12px 3px' }} />
      {/* headline */}
      <div style={{ position: 'absolute', left: 60, top: headY - 60, transformOrigin: 'left top', transform: `scale(${headS})`, width: 1000 }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: 14, fontFamily: MONO, fontSize: 24, letterSpacing: '0.06em', color: C.ash, opacity: at(t, 0.1, 0.4), marginBottom: 20 }}>
          <span style={{ width: 5, height: 5, background: C.signal }} />THE STACK
        </div>
        <div style={{ fontFamily: SANS, fontWeight: 500, fontSize: 104, letterSpacing: '-0.045em', lineHeight: 1, whiteSpace: 'nowrap' }}>
          {HEAD.map(([txt, col], hi) => (
            <span key={hi} style={{ color: col }}>
              {txt.split('').map((ch, ci) => {
                const idx = shown++;
                return (
                  <React.Fragment key={ci}>
                    <span style={{ opacity: idx < typed ? 1 : 0, whiteSpace: 'pre' }}>{ch}</span>
                    {idx === typed - 1 && caretOn && typed < HEAD_LEN ? <span style={{ position: 'relative', display: 'inline-block', width: 0 }}><span style={{ position: 'absolute', left: 6, bottom: 8, width: 38, height: 7, background: C.signal }} /></span> : null}
                  </React.Fragment>
                );
              })}
            </span>
          ))}
        </div>
      </div>

      <svg width={1080} height={1350} style={{ position: 'absolute', inset: 0 }}>
        {/* prompt pill, collapsing into the hub */}
        <g opacity={pillIn} transform={`translate(0 ${(1 - pillIn) * 20})`}>
          <rect x={px} y={py} width={pw} height={ph} rx={collapse > 0.5 ? 26 : 36} fill={C.card} stroke={C.graphite} />
          <g opacity={inner}>
            {MODELS.map((m, i) => {
              const w = m.length * 11 + 40, x0 = 92 + MODELS.slice(0, i).reduce((a, n) => a + n.length * 11 + 52, 0), o = at(t, 3.3 + i * 0.18, 0.3);
              return (
                <g key={m} opacity={o} transform={`translate(${x0} ${326 + (1 - o) * 8})`}>
                  <rect width={w} height={42} rx={21} fill={C.raise} stroke={C.graphite} />
                  <rect x={16} y={18} width={5} height={5} fill={C.signal} />
                  <text x={30} y={28} fontFamily={SANS} fontWeight={500} fontSize={20} fill={C.bone}>{m}</text>
                </g>
              );
            })}
            <text x={92} y={440} fontFamily={SANS} fontWeight={400} fontSize={38} letterSpacing="-0.02em" fill={C.bone}>{PROMPT.slice(0, chars)}</text>
            {chars < PROMPT.length && chars > 0 ? <rect x={92 + chars * 16.3} y={410} width={3} height={42} fill={C.signal} /> : null}
            <circle cx={960} cy={470} r={30} fill={C.bone} />
            <path d="M960 484 V456 M948 467 L960 455 L972 467" fill="none" stroke={C.black} strokeWidth={3} strokeLinecap="round" strokeLinejoin="round" />
          </g>
          <rect x={px + pw / 2 - 14} y={py + ph / 2 - 14} width={28} height={28} fill={C.signal} opacity={collapse > 0.6 ? at(t, 5.3, 0.3) : 0} />
        </g>

        {/* threads: hub -> trunk -> models -> tools */}
        <g stroke={LINE} strokeWidth={2} fill="none" strokeLinecap="round">
          <line x1={156} y1={770} x2={156 + 84 * hubLine} y2={770} />
          <line x1={240} y1={770 - 300 * trunk} x2={240} y2={770 + 300 * trunk} />
          {MODELS.map((_, i) => <line key={`m${i}`} x1={240} y1={ROW(i)} x2={240 + 84 * at(t, 5.8 + i * 0.1, 0.35, move)} y2={ROW(i)} />)}
          {MODELS.map((_, i) => <line key={`t${i}`} x1={630} y1={ROW(i)} x2={630 + 54 * at(t, 6.9 + i * 0.1, 0.35, move)} y2={ROW(i)} strokeDasharray="2 8" stroke={C.signal} />)}
        </g>
        {MODELS.map((_, i) => <circle key={`md${i}`} cx={324} cy={ROW(i)} r={4.5} fill={C.signal} opacity={at(t, 6.1 + i * 0.1, 0.2)} />)}
        {MODELS.map((_, i) => <circle key={`td${i}`} cx={684} cy={ROW(i)} r={4.5} fill={C.signal} opacity={at(t, 7.2 + i * 0.1, 0.2)} />)}
        {MODELS.map((_, i) => <circle key={`fl${i}`} cx={240 + 444 * at(t, 8.5 + i * 0.14, 1.1, move)} cy={ROW(i)} r={4} fill={C.signal} opacity={at(t, 8.5 + i * 0.14, 0.1) * (1 - at(t, 9.45 + i * 0.14, 0.15))} />)}

        <Label x={330} y={396} text="MODELS" o={at(t, 5.8, 0.4)} />
        <Label x={690} y={396} text="SHIP" o={at(t, 7.0, 0.4)} />
        {MODELS.map((m, i) => <Card key={m} x={330} y={ROW(i) - 52} name={m} tag="MODEL" o={at(t, 6.0 + i * 0.12, 0.4)} />)}
        {TOOLS.map((m, i) => <Card key={m} x={690} y={ROW(i) - 52} name={m} tag="SHIP" o={at(t, 7.3 + i * 0.12, 0.4)} />)}

        <Label x={60} y={1236} text="AI-ASSISTED, BUILT ON BRAND" o={at(t, 8.8, 0.5)} />
        <g opacity={cursorO}><Cursor x={cur.x} y={cur.y} down={t >= 4.6 && t < 4.85} /></g>
      </svg>
      {[2.8, 4.62, 5.8, 7.3].map((a) => <Sequence key={a} from={Math.round(a * 60)}><Audio src={staticFile('sfx/mixkit-3124.wav')} volume={0.35} /></Sequence>)}
    </AbsoluteFill>
  );
};
