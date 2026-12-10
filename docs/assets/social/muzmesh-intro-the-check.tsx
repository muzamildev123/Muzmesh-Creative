// Intro scene "the check" (12 s, 60 fps), Brand v2. The AI drafts a page, the brand checker flags one break (orange used as a
// large fill), a person fixes it and approves, and the page goes live. The checklist is the real one we run. Draft.
import React from 'react';
import { AbsoluteFill, Audio, Easing, Sequence, interpolate, staticFile, useCurrentFrame } from 'remotion';
import '@fontsource-variable/inter-tight';
import '@fontsource-variable/jetbrains-mono';

const C = { black: '#000000', raise: '#0E0E10', card: '#141418', graphite: '#2C2C35', bone: '#F4F4F1', ash: '#77777C', signal: '#F2580F', onAccent: '#0E0E10' };
const MONO = '"JetBrains Mono Variable", monospace';
const SANS = '"Inter Tight Variable", sans-serif';
const SLOW = 1.5; // same unhurried pace as the brief scene
const k = { extrapolateLeft: 'clamp', extrapolateRight: 'clamp' } as const;
const move = Easing.bezier(0.45, 0, 0.2, 1);
const soft = Easing.bezier(0.33, 1, 0.68, 1);
const at = (t: number, s: number, d: number, e = soft) => interpolate(t, [s, s + d], [0, 1], { ...k, easing: e });

const FR = { x: 60, y: 230, w: 960, h: 540 };
const HERO = { x: 600, y: 300, w: 380, h: 420 };
const ROWS = [
  { n: 'COLOUR', ok: 'ONE ACCENT, USED SPARINGLY', bad: 'ORANGE USED AS A LARGE FILL' },
  { n: 'TYPE', ok: 'INTER TIGHT + JETBRAINS MONO' },
  { n: 'SIZES', ok: 'TRACKING MATCHES TYPE SIZE' },
  { n: 'LOGO', ok: 'WORDMARK UNCHANGED, CLEAR SPACE KEPT' },
  { n: 'VOICE', ok: 'SHORT AND TRUE, NO BANNED WORDS' },
];
const RY = (i: number) => 800 + i * 68;
const START = (i: number) => 4.9 + 0.32 * i;
const FIX = 8.0;
const HEAD = [['Then ', C.ash], ['we check it', C.bone], ['.', C.signal]] as const;
const HEAD_LEN = HEAD.reduce((a, h) => a + h[0].length, 0);

const Label: React.FC<{ x: number; y: number; text: string; o?: number; color?: string }> = ({ x, y, text, o = 1, color = C.ash }) => (
  <g opacity={o}><rect x={x} y={y - 12} width={5} height={5} fill={C.signal} /><text x={x + 16} y={y} fontFamily={MONO} fontSize={18} letterSpacing="0.06em" fill={color}>{text}</text></g>
);
const Cursor: React.FC<{ x: number; y: number; down: boolean }> = ({ x, y, down }) => (
  <g transform={`translate(${x} ${y}) scale(${down ? 1.35 : 1.5})`}>
    <path d="M0 0 L0 22 L6 17 L10 26 L14 24 L10 15 L18 15 Z" fill={C.bone} stroke={C.black} strokeWidth={1.4} strokeLinejoin="round" />
    <g transform={`translate(${x > 800 ? -96 : 14} 26)`}><rect width={96} height={26} rx={6} fill={C.signal} /><text x={48} y={18} textAnchor="middle" fontFamily={MONO} fontSize={14} fill={C.onAccent}>muzmesh</text></g>
  </g>
);

export const Check: React.FC = () => {
  const t = useCurrentFrame() / 60 / SLOW;
  const typed = Math.round(interpolate(t, [0.4, 1.7], [0, HEAD_LEN], { ...k, easing: Easing.linear }));
  const lift = at(t, 2.0, 0.8, move);
  const headTop = 520 + (64 - 520) * lift, headS = 1 - 0.5 * lift;
  let shown = 0;

  const frameIn = at(t, 2.4, 0.5);
  const fix = at(t, 7.4, 0.6, move);
  const flagBox = at(t, 5.3, 0.3) * (1 - at(t, 7.5, 0.3));
  const scan = at(t, 4.8, 1.9, Easing.linear);
  const allOk = t >= 8.4;
  const approve = at(t, 9.2, 0.25);
  const live = at(t, 10.0, 0.4);

  const rowState = (i: number) => {
    const s = START(i);
    if (t < s) return { st: 'idle', since: 0 };
    if (t < s + 0.35) return { st: 'spin', since: t - s };
    if (i === 0) return t < FIX ? { st: 'flag', since: t - (s + 0.35) } : { st: 'ok', since: t - FIX };
    return { st: 'ok', since: t - (s + 0.35) };
  };

  const KT = [6.4, 7.2, 7.55, 9.0, 9.5, 10.1];
  const cx = interpolate(t, KT, [1050, 790, 790, 900, 900, 1060], { ...k, easing: move }), cy = interpolate(t, KT, [1000, 500, 500, 1192, 1192, 1260], { ...k, easing: move });
  const cursorO = at(t, 6.4, 0.3) * (1 - at(t, 9.8, 0.3));
  const press = (t >= 7.3 && t < 7.5) || (t >= 9.2 && t < 9.4);

  return (
    <AbsoluteFill style={{ background: C.black }}>
      <AbsoluteFill style={{ opacity: at(t, 1.6, 0.8), backgroundImage: `radial-gradient(${C.graphite} 1.6px, transparent 1.7px)`, backgroundSize: '48px 48px', backgroundPosition: '12px 3px' }} />
      <div style={{ position: 'absolute', left: 60, top: headTop, transformOrigin: 'left top', transform: `scale(${headS})`, width: 1000 }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: 14, fontFamily: MONO, fontSize: 24, letterSpacing: '0.06em', color: C.ash, opacity: at(t, 0.1, 0.4), marginBottom: 24 }}>
          <span style={{ width: 5, height: 5, background: C.signal, display: 'inline-block' }} />THE CHECK
        </div>
        <div style={{ fontFamily: SANS, fontWeight: 500, fontSize: 104, letterSpacing: '-0.045em', lineHeight: 1.04, whiteSpace: 'nowrap' }}>
          {HEAD.map(([txt, col], hi) => (
            <span key={hi} style={{ color: col }}>
              {txt.split('').map((ch, ci) => {
                const idx = shown++;
                return (
                  <React.Fragment key={ci}>
                    <span style={{ opacity: idx < typed ? 1 : 0, whiteSpace: 'pre' }}>{ch}</span>
                    {idx === typed - 1 && typed < HEAD_LEN && Math.floor(t * 4) % 2 === 0 ? <span style={{ position: 'relative', display: 'inline-block', width: 0 }}><span style={{ position: 'absolute', left: 6, bottom: 10, width: 38, height: 7, background: C.signal }} /></span> : null}
                  </React.Fragment>
                );
              })}
            </span>
          ))}
        </div>
      </div>

      <svg width={1080} height={1350} style={{ position: 'absolute', inset: 0 }}>
        <defs>
          <clipPath id="l1"><rect x={90} y={300} width={460 * at(t, 2.8, 0.5)} height={80} /></clipPath>
          <clipPath id="l2"><rect x={90} y={380} width={460 * at(t, 3.1, 0.55)} height={80} /></clipPath>
          <clipPath id="hero"><rect x={HERO.x} y={HERO.y + HERO.h * (1 - at(t, 4.1, 0.55, move))} width={HERO.w} height={HERO.h} /></clipPath>
        </defs>

        {/* the page the AI drafts */}
        <Label x={FR.x} y={FR.y - 18} text={t < FIX ? 'AI DRAFT · V1' : 'AI DRAFT · V2'} o={frameIn} />
        <g opacity={frameIn} transform={`translate(0 ${(1 - frameIn) * 16})`}>
          <rect x={FR.x} y={FR.y} width={FR.w} height={FR.h} rx={22} fill={C.raise} stroke={C.graphite} />
          <line x1={FR.x} x2={FR.x + FR.w} y1={FR.y + 48} y2={FR.y + 48} stroke={C.graphite} />
          {[0, 1, 2].map((i) => <circle key={i} cx={FR.x + 28 + i * 22} cy={FR.y + 24} r={6} fill={C.graphite} />)}
          <rect x={FR.x + 330} y={FR.y + 10} width={300} height={28} rx={14} fill={C.card} />
          <text x={FR.x + 480} y={FR.y + 30} textAnchor="middle" fontFamily={MONO} fontSize={14} letterSpacing="0.06em" fill={C.ash}>localbakery.com</text>
          <g opacity={live}><circle cx={FR.x + FR.w - 90} cy={FR.y + 24} r={5 + Math.sin(t * 6) * 0.8} fill={C.signal} /><text x={FR.x + FR.w - 74} y={FR.y + 29} fontFamily={MONO} fontSize={14} letterSpacing="0.06em" fill={C.bone}>LIVE</text></g>

          <g clipPath="url(#l1)"><text x={100} y={366} fontFamily={SANS} fontWeight={500} fontSize={64} letterSpacing="-0.035em" fill={C.ash}>Fresh bread,</text></g>
          <g clipPath="url(#l2)"><text x={100} y={436} fontFamily={SANS} fontWeight={500} fontSize={64} letterSpacing="-0.035em" fill={C.bone}>every morning.</text></g>
          <g opacity={at(t, 3.6, 0.4)}>
            <text x={100} y={494} fontFamily={SANS} fontSize={26} fill={C.ash}>Order by 9pm.</text>
            <text x={100} y={528} fontFamily={SANS} fontSize={26} fill={C.ash}>Pick up at 7am.</text>
          </g>
          <g opacity={at(t, 3.9, 0.3)} transform={`translate(${100} ${566 + (1 - at(t, 3.9, 0.3)) * 10})`}>
            <rect width={210} height={62} rx={31} fill={C.signal} />
            <text x={105} y={40} textAnchor="middle" fontFamily={SANS} fontWeight={600} fontSize={26} fill={C.onAccent}>Order now</text>
          </g>
          <g clipPath="url(#hero)">
            <rect x={HERO.x} y={HERO.y} width={HERO.w} height={HERO.h} rx={22} fill={C.signal} opacity={1 - fix} />
            <rect x={HERO.x} y={HERO.y} width={HERO.w} height={HERO.h} rx={22} fill={C.graphite} opacity={fix} />
            <path d="M630 650 C720 500 860 470 950 540" fill="none" stroke={C.bone} strokeWidth={3} strokeLinecap="round" opacity={fix} />
            <rect x={943} y={533} width={14} height={14} fill={C.signal} opacity={fix} />
          </g>
          {/* the checker scanning the page */}
          {scan > 0 && scan < 1 ? <line x1={FR.x + 8} x2={FR.x + FR.w - 8} y1={FR.y + 52 + (FR.h - 60) * scan} y2={FR.y + 52 + (FR.h - 60) * scan} stroke={C.signal} strokeWidth={2} opacity={0.9} /> : null}
        </g>

        {/* flag on the large orange fill */}
        <g opacity={flagBox}>
          <rect x={HERO.x - 8} y={HERO.y - 8} width={HERO.w + 16} height={HERO.h + 16} rx={26} fill="none" stroke={C.bone} strokeWidth={1.5} strokeDasharray="6 6" />
          {[[0, 0], [1, 0], [0, 1], [1, 1]].map(([a, b]) => <rect key={`${a}${b}`} x={HERO.x - 8 + a * (HERO.w + 16) - 5} y={HERO.y - 8 + b * (HERO.h + 16) - 5} width={10} height={10} fill={C.bone} stroke={C.signal} strokeWidth={1.5} />)}
          <rect x={HERO.x + HERO.w - 188} y={HERO.y - 52} width={188} height={34} rx={6} fill={C.signal} />
          <text x={HERO.x + HERO.w - 94} y={HERO.y - 29} textAnchor="middle" fontFamily={MONO} fontSize={16} fill={C.onAccent}>FILL TOO LARGE</text>
        </g>

        {/* the checklist */}
        {ROWS.map((r, i) => {
          const { st, since } = rowState(i);
          const o = at(t, 4.5 + i * 0.08, 0.35), y = RY(i), pop = 0.6 + 0.4 * at(since, 0, 0.25, Easing.bezier(0.34, 1.56, 0.64, 1));
          const bad = i === 0 && st === 'flag';
          const cxi = FR.x + 40, cyi = y + 29;
          return (
            <g key={r.n} opacity={o} transform={`translate(0 ${(1 - o) * 12})`}>
              <rect x={FR.x} y={y} width={FR.w} height={58} rx={18} fill={C.raise} stroke={bad ? C.signal : C.graphite} />
              <g transform={`translate(${cxi} ${cyi}) scale(${st === 'ok' || st === 'flag' ? pop : 1})`}>
                {st === 'idle' && <circle r={15} fill="none" stroke={C.graphite} strokeWidth={2} />}
                {st === 'spin' && <circle r={15} fill="none" stroke={C.signal} strokeWidth={3} strokeLinecap="round" strokeDasharray="30 70" transform={`rotate(${t * 720})`} />}
                {st === 'ok' && <><circle r={15} fill={C.bone} /><path d="M-7 0 L-2 5 L7 -5" fill="none" stroke={C.black} strokeWidth={3} strokeLinecap="round" strokeLinejoin="round" /></>}
                {st === 'flag' && <><circle r={15} fill={C.signal} /><path d="M0 -7 V2 M0 7 V7.5" stroke={C.onAccent} strokeWidth={3.2} strokeLinecap="round" /></>}
              </g>
              <text x={FR.x + 78} y={y + 36} fontFamily={MONO} fontSize={20} letterSpacing="0.06em" fill={C.bone}>{r.n}</text>
              <text x={FR.x + 220} y={y + 35} fontFamily={MONO} fontSize={16} letterSpacing="0.06em" fill={bad ? C.signal : C.ash}>{bad ? r.bad : st === 'ok' ? r.ok : st === 'spin' ? 'CHECKING' : ''}</text>
            </g>
          );
        })}

        {/* result and approval */}
        <g opacity={at(t, 6.9, 0.4)}><Label x={60} y={1200} text={allOk ? 'ON BRAND · 5 / 5' : '4 / 5 PASS · 1 FLAGGED'} color={allOk ? C.bone : C.ash} /></g>
        <g opacity={at(t, 8.5, 0.4)} transform={`translate(780 1166) ${approve > 0 && approve < 1 ? 'translate(6 3) scale(0.97)' : ''}`}>
          <rect width={240} height={64} rx={32} fill={approve > 0.5 ? C.card : C.bone} stroke={approve > 0.5 ? C.graphite : C.bone} />
          {approve > 0.5 ? (
            <><rect x={32} y={30} width={5} height={5} fill={C.signal} /><text x={50} y={39} fontFamily={MONO} fontSize={19} letterSpacing="0.06em" fill={C.bone}>APPROVED</text><path d="M196 33 L203 40 L215 26" fill="none" stroke={C.bone} strokeWidth={3} strokeLinecap="round" strokeLinejoin="round" /></>
          ) : <text x={120} y={41} textAnchor="middle" fontFamily={SANS} fontWeight={600} fontSize={24} fill={C.onAccent}>Approve</text>}
        </g>
        <g opacity={at(t, 10.2, 0.5)}><text x={60} y={1290} fontFamily={MONO} fontSize={16} letterSpacing="0.06em" fill={C.ash}>REVIEWED BY OUR TEAM BEFORE IT SHIPS</text></g>
        <g opacity={cursorO}><Cursor x={cx} y={cy} down={press} /></g>
      </svg>
      {[2.4, 5.3, 7.3, 9.2].map((a) => <Sequence key={a} from={Math.round(a * 60 * SLOW)}><Audio src={staticFile('sfx/mixkit-3124.wav')} volume={0.3} /></Sequence>)}
    </AbsoluteFill>
  );
};
