// Intro scene "the AI stack" (15 s, 60 fps), Brand v2. One prompt is typed and sent; the muzmesh tile feeds a hub that
// branches out to the models we use, then the same lines carry the tools that ship the work. Draft.
import React from 'react';
import { AbsoluteFill, Audio, Easing, Img, Sequence, interpolate, staticFile, useCurrentFrame } from 'remotion';
import { getBoundingBox } from '@remotion/paths';
import '@fontsource-variable/inter-tight';
import '@fontsource-variable/jetbrains-mono';
import { WORDMARK_D } from './wordmark';
import { LOGOS } from './logos';

const C = { black: '#000000', raise: '#0E0E10', card: '#141418', graphite: '#2C2C35', bone: '#F4F4F1', ash: '#77777C', signal: '#F2580F', onAccent: '#0E0E10' };
const MONO = '"JetBrains Mono Variable", monospace';
const SANS = '"Inter Tight Variable", sans-serif';
const k = { extrapolateLeft: 'clamp', extrapolateRight: 'clamp' } as const;
const move = Easing.bezier(0.45, 0, 0.2, 1);
const soft = Easing.bezier(0.33, 1, 0.68, 1);
const at = (t: number, s: number, d: number, e = soft) => interpolate(t, [s, s + d], [0, 1], { ...k, easing: e });
const LINE = 'rgba(119,119,124,0.55)';

type Item = { name: string; logo: string; tag: string };
const MODELS: Item[] = [
  { name: 'Claude', logo: 'claude', tag: 'MODEL' }, { name: 'ChatGPT', logo: 'chatgpt', tag: 'MODEL' }, { name: 'Gemini', logo: 'gemini', tag: 'MODEL' },
  { name: 'Grok', logo: 'grok', tag: 'MODEL' }, { name: 'DeepSeek', logo: 'deepseek', tag: 'MODEL' }, { name: 'Perplexity', logo: 'perplexity', tag: 'MODEL' },
  { name: 'Higgsfield', logo: 'higgsfield', tag: 'VIDEO + IMAGE' },
];
const TOOLS: Item[] = [
  { name: 'Vercel', logo: 'vercel', tag: 'HOSTING' }, { name: 'Sanity', logo: 'sanity', tag: 'CONTENT' }, { name: 'Supabase', logo: 'supabase', tag: 'DATABASE' },
  { name: 'GitHub', logo: 'github', tag: 'CODE' }, { name: 'Figma', logo: 'figma', tag: 'DESIGN' },
];
const CHIPS = [MODELS[0], MODELS[1], MODELS[2], MODELS[3], MODELS[6]];
const ROWY = (i: number) => 675 + (i - 3) * 120;
const CX = 560, CW = 460, TRUNK = 470, HUB = { x: 270, y: 620, s: 110 }, TILE = { x: 56, y: 620, s: 110 };
const PROMPT = 'Build a launch page for a local bakery';
const LINES = [[['We pick the best', C.ash]], [['AI for each job', C.bone], ['.', C.signal]]] as const;
const TOTAL = LINES.flat().reduce((a, l) => a + l[0].length, 0);

const Logo: React.FC<{ id: string; size: number; fill: string; r?: number }> = ({ id, size, fill, r = 6 }) =>
  id === 'higgsfield'
    ? <Img src={staticFile('logos/higgsfield.png')} width={size} height={size} style={{ borderRadius: r, display: 'block' }} />
    : <svg width={size} height={size} viewBox="0 0 24 24" fill={fill} style={{ display: 'block' }} dangerouslySetInnerHTML={{ __html: LOGOS[id] }} />;

const M_BOX = getBoundingBox(WORDMARK_D.split('Z')[0] + 'Z');
const MS = 50 / (M_BOX.x2 - M_BOX.x1);

const Cursor: React.FC<{ x: number; y: number; down: boolean }> = ({ x, y, down }) => (
  <g transform={`translate(${x} ${y}) scale(${down ? 1.35 : 1.5})`}>
    <path d="M0 0 L0 22 L6 17 L10 26 L14 24 L10 15 L18 15 Z" fill={C.bone} stroke={C.black} strokeWidth={1.4} strokeLinejoin="round" />
    <g transform={`translate(${x > 800 ? -96 : 14} 26)`}><rect width={96} height={26} rx={6} fill={C.signal} /><text x={48} y={18} textAnchor="middle" fontFamily={MONO} fontSize={14} fill={C.onAccent}>muzmesh</text></g>
  </g>
);
const Label: React.FC<{ x: number; y: number; text: string; o?: number }> = ({ x, y, text, o = 1 }) => (
  <g opacity={o}><rect x={x} y={y - 12} width={5} height={5} fill={C.signal} /><text x={x + 16} y={y} fontFamily={MONO} fontSize={18} letterSpacing="0.06em" fill={C.ash}>{text}</text></g>
);
const Card: React.FC<{ it: Item; y: number; o: number }> = ({ it, y, o }) => (
  <g opacity={o} transform={`translate(${CX + (1 - o) * 18} ${y - 50})`}>
    <rect width={CW} height={100} rx={22} fill={C.raise} stroke={C.graphite} />
    <rect x={18} y={18} width={64} height={64} rx={16} fill={it.logo === 'higgsfield' ? C.raise : C.bone} />
    <g transform="translate(32 32)">{it.logo === 'higgsfield' ? <foreignObject width={64} height={64} x={-14} y={-14}><Logo id="higgsfield" size={64} fill={C.bone} r={16} /></foreignObject> : <foreignObject width={36} height={36}><Logo id={it.logo} size={36} fill={C.black} /></foreignObject>}</g>
    <text x={104} y={52} fontFamily={SANS} fontWeight={500} fontSize={34} letterSpacing="-0.02em" fill={C.bone}>{it.name}</text>
    <text x={104} y={78} fontFamily={MONO} fontSize={16} letterSpacing="0.06em" fill={C.ash}>{it.tag}</text>
  </g>
);

export const Stack: React.FC = () => {
  const t = useCurrentFrame() / 60;
  // headline
  const typed = Math.round(interpolate(t, [0.4, 2.2], [0, TOTAL], { ...k, easing: Easing.linear }));
  const lift = at(t, 2.8, 0.8, move);
  const headTop = 500 + (64 - 500) * lift, headS = 1 - 0.5 * lift;
  let shown = 0;

  // prompt pill, send, collapse into the muzmesh tile
  const pillIn = at(t, 3.4, 0.5), pc = at(t, 7.2, 0.8, move), pillOut = 1 - at(t, 7.95, 0.2);
  const press = t >= 6.85 && t < 7.1;
  const chars = Math.round(interpolate(t, [4.9, 6.2], [0, PROMPT.length], { ...k, easing: Easing.linear }));
  const contentO = 1 - at(t, 7.1, 0.25);
  const pill = { l: 60 + (TILE.x - 60) * pc, top: 330 + (TILE.y - 330) * pc, w: 960 + (TILE.s - 960) * pc, h: 270 + (TILE.s - 270) * pc, r: 36 + (26 - 36) * pc };

  // threads and the hub that switches between models
  const TR = (j: number) => 675 + (j - 2) * 130;
  const l1 = at(t, 8.1, 0.4, move), l2 = at(t, 11.0, 0.4, move), trunk = at(t, 11.3, 0.6, move);
  const ext = 260;
  const hubO = at(t, 8.2, 0.4), tileO = at(t, 7.8, 0.3);
  const STEP = 0.34, cycT = 8.6, cycEnd = cycT + MODELS.length * STEP;
  const ci = Math.min(MODELS.length - 1, Math.max(0, Math.floor((t - cycT) / STEP)));
  const within = t - cycT - ci * STEP;
  const cycleO = at(t, cycT - 0.1, 0.15) * (1 - at(t, cycEnd, 0.25));
  const logoO = t >= cycT && t < cycEnd ? Math.min(1, within / 0.07) : 0;
  const logoS = 0.85 + 0.15 * Math.min(1, within / 0.14);
  const cur = MODELS[ci];
  const cursorKT = [5.6, 6.8, 7.1, 7.7];
  const cx = interpolate(t, cursorKT, [1050, 962, 962, 1060], { ...k, easing: move }), cy = interpolate(t, cursorKT, [820, 546, 546, 620], { ...k, easing: move });
  const cursorO = at(t, 5.6, 0.3) * (1 - at(t, 7.4, 0.3));
  const flow = (j: number) => {
    const u = at(t, 12.7 + j * 0.12, 1.1, move), y = TR(j), d1 = 90, d2 = Math.abs(y - 675), d3 = 90, d = u * (d1 + d2 + d3);
    if (d <= d1) return { x: 380 + d, y: 675 };
    if (d <= d1 + d2) return { x: TRUNK, y: 675 + Math.sign(y - 675) * (d - d1) };
    return { x: TRUNK + (d - d1 - d2), y };
  };
  const logoSize = cur.logo === 'higgsfield' ? 70 : 58;

  return (
    <AbsoluteFill style={{ background: C.black }}>
      <AbsoluteFill style={{ opacity: at(t, 2.0, 0.8), backgroundImage: `radial-gradient(${C.graphite} 1.6px, transparent 1.7px)`, backgroundSize: '48px 48px', backgroundPosition: '12px 3px' }} />
      <svg width={1080} height={1350} style={{ position: 'absolute', inset: 0 }}>
        <g stroke={LINE} strokeWidth={2} fill="none" strokeLinecap="round">
          <line x1={TILE.x + TILE.s} y1={675} x2={TILE.x + TILE.s + (HUB.x - TILE.x - TILE.s) * l1} y2={675} />
          <line x1={HUB.x + HUB.s} y1={675} x2={HUB.x + HUB.s + (TRUNK - HUB.x - HUB.s) * l2} y2={675} />
          <line x1={TRUNK} y1={675 - ext * trunk} x2={TRUNK} y2={675 + ext * trunk} />
          {TOOLS.map((_, j) => <line key={j} x1={TRUNK} y1={TR(j)} x2={TRUNK + (CX - TRUNK) * at(t, 11.6 + j * 0.08, 0.35, move)} y2={TR(j)} />)}
        </g>
        {TOOLS.map((_, j) => <circle key={j} cx={CX - 4} cy={TR(j)} r={4.5} fill={C.signal} opacity={at(t, 11.9 + j * 0.08, 0.2)} />)}

        <g opacity={tileO}>
          <rect x={TILE.x} y={TILE.y} width={TILE.s} height={TILE.s} rx={26} fill={C.black} stroke={C.bone} strokeWidth={2} />
          <g transform={`translate(${TILE.x + 22 - M_BOX.x1 * MS} ${TILE.y + 72}) scale(${MS})`}><path d={WORDMARK_D.split('Z')[0] + 'Z'} fill={C.bone} /></g>
          <rect x={TILE.x + 22 + 53} y={TILE.y + 72 - 9} width={9} height={9} fill={C.signal} />
          <text x={TILE.x + TILE.s / 2} y={TILE.y + TILE.s + 34} textAnchor="middle" fontFamily={MONO} fontSize={16} letterSpacing="0.06em" fill={C.ash}>MUZMESH</text>
        </g>

        {/* the hub: one square that switches between the models */}
        <g opacity={hubO}>
          <rect x={HUB.x} y={HUB.y} width={HUB.s} height={HUB.s} rx={26} fill={C.card} stroke={C.graphite} />
          <rect x={HUB.x} y={HUB.y} width={HUB.s} height={HUB.s} rx={26} fill={C.bone} opacity={cycleO} />
          <path transform={`translate(${HUB.x + 55} ${HUB.y + 55})`} d="M0 -28 C3 -9 9 -3 28 0 C9 3 3 9 0 28 C-3 9 -9 3 -28 0 C-9 -3 -3 -9 0 -28 Z" fill={C.bone} opacity={1 - cycleO} />
          {logoO > 0 && (
            <g opacity={logoO} transform={`translate(${HUB.x + 55} ${HUB.y + 55}) scale(${logoS}) translate(${-logoSize / 2} ${-logoSize / 2})`}>
              <foreignObject width={logoSize} height={logoSize}><Logo id={cur.logo} size={logoSize} fill={C.black} r={16} /></foreignObject>
            </g>
          )}
          <text x={HUB.x + 55} y={HUB.y - 24} textAnchor="middle" fontFamily={MONO} fontSize={17} letterSpacing="0.06em" fill={C.bone} opacity={at(t, cycT - 0.1, 0.15) * (1 - at(t, cycEnd, 0.2))}>{cur.name.toUpperCase()}</text>
          <text x={HUB.x + 55} y={HUB.y - 24} textAnchor="middle" fontFamily={MONO} fontSize={17} letterSpacing="0.06em" fill={C.ash} opacity={at(t, cycEnd + 0.1, 0.3) * (1 - at(t, 12.6, 0.3))}>AI-ASSISTED</text>
          <text x={HUB.x + 55} y={HUB.y - 24} textAnchor="middle" fontFamily={MONO} fontSize={17} letterSpacing="0.06em" fill={C.bone} opacity={at(t, 12.9, 0.3)}>LIVE IN 5 DAYS</text>
        </g>

        {/* the tools that ship the work */}
        <Label x={CX} y={246 + 70} text="THE TOOLS WE SHIP WITH" o={at(t, 11.6, 0.4)} />
        {TOOLS.map((m, j) => <Card key={m.name} it={m} y={TR(j)} o={at(t, 11.8 + j * 0.12, 0.45)} />)}
        {TOOLS.map((_, j) => { const p = flow(j); const o = at(t, 12.7 + j * 0.12, 0.1) * (1 - at(t, 13.6 + j * 0.12, 0.15)); return o > 0 ? <circle key={j} cx={p.x} cy={p.y} r={4.5} fill={C.signal} opacity={o} /> : null; })}
        <Label x={60} y={1236} text="AI-ASSISTED, BUILT ON BRAND" o={at(t, 13.5, 0.5)} />
      </svg>

      {/* headline */}
      <div style={{ position: 'absolute', left: 60, top: headTop, transformOrigin: 'left top', transform: `scale(${headS})`, width: 1000 }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: 14, fontFamily: MONO, fontSize: 24, letterSpacing: '0.06em', color: C.ash, opacity: at(t, 0.1, 0.4), marginBottom: 24 }}>
          <span style={{ width: 5, height: 5, background: C.signal, display: 'inline-block' }} />THE STACK
        </div>
        {LINES.map((line, li) => (
          <div key={li} style={{ fontFamily: SANS, fontWeight: 500, fontSize: 104, letterSpacing: '-0.045em', lineHeight: 1.04, whiteSpace: 'nowrap' }}>
            {line.map(([txt, col], hi) => (
              <span key={hi} style={{ color: col }}>
                {txt.split('').map((ch, ci) => {
                  const idx = shown++;
                  return (
                    <React.Fragment key={ci}>
                      <span style={{ opacity: idx < typed ? 1 : 0, whiteSpace: 'pre' }}>{ch}</span>
                      {idx === typed - 1 && typed < TOTAL && Math.floor(t * 4) % 2 === 0 ? <span style={{ position: 'relative', display: 'inline-block', width: 0 }}><span style={{ position: 'absolute', left: 6, bottom: 10, width: 38, height: 7, background: C.signal }} /></span> : null}
                    </React.Fragment>
                  );
                })}
              </span>
            ))}
          </div>
        ))}
      </div>

      {/* prompt box */}
      <div style={{ position: 'absolute', left: pill.l, top: pill.top, width: pill.w, height: pill.h, borderRadius: pill.r, background: C.card, border: `1px solid ${C.graphite}`, overflow: 'hidden', opacity: pillIn * pillOut, transform: `translateY(${(1 - pillIn) * 20}px)` }}>
        <div style={{ opacity: contentO, width: 960, padding: '26px 30px', boxSizing: 'border-box' }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: 12, fontFamily: MONO, fontSize: 16, letterSpacing: '0.06em', color: C.ash }}><span style={{ width: 5, height: 5, background: C.signal, display: 'inline-block' }} />CLIENT BRIEF</div>
          <div style={{ display: 'flex', gap: 10, marginTop: 20, height: 46 }}>
            {CHIPS.map((m, i) => {
              const o = at(t, 3.9 + i * 0.2, 0.35);
              return (
                <div key={m.name} style={{ opacity: o, transform: `translateY(${(1 - o) * 8}px)`, display: 'flex', alignItems: 'center', gap: 10, height: 46, padding: '0 18px 0 14px', borderRadius: 23, background: C.raise, border: `1px solid ${C.graphite}`, fontFamily: SANS, fontWeight: 500, fontSize: 21, color: C.bone }}>
                  <Logo id={m.logo} size={22} fill={C.bone} r={5} />{m.name}
                </div>
              );
            })}
          </div>
          <div style={{ marginTop: 28, fontFamily: SANS, fontWeight: 400, fontSize: 40, letterSpacing: '-0.02em', color: C.bone, whiteSpace: 'nowrap', height: 50 }}>
            {PROMPT.slice(0, chars)}{t < 7.0 ? <span style={{ display: 'inline-block', width: 3, height: 42, background: C.signal, marginLeft: 4, verticalAlign: 'middle', opacity: Math.floor(t * 3) % 2 === 0 || chars < PROMPT.length ? 1 : 0 }} /> : null}
          </div>
          <div style={{ position: 'absolute', right: 28, bottom: 24, width: 60, height: 60, borderRadius: 30, background: C.bone, display: 'flex', alignItems: 'center', justifyContent: 'center', transform: press ? 'scale(0.9)' : 'none' }}>
            <svg width={28} height={28} viewBox="0 0 28 28" fill="none" stroke={C.black} strokeWidth={3} strokeLinecap="round" strokeLinejoin="round"><path d="M14 24 V5 M5 13 L14 4 L23 13" /></svg>
          </div>
        </div>
      </div>

      <svg width={1080} height={1350} style={{ position: 'absolute', inset: 0 }}><g opacity={cursorO}><Cursor x={cx} y={cy} down={press} /></g></svg>
      {[0.4, 3.4, 6.9, 8.1, 8.6, 11.8].map((a) => <Sequence key={a} from={Math.round(a * 60)}><Audio src={staticFile('sfx/mixkit-3124.wav')} volume={0.3} /></Sequence>)}
    </AbsoluteFill>
  );
};
