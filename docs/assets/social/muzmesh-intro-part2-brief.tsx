// Part 2 (10-18 s), Brand v2: the brief. A frame is drawn on the design canvas, the business type is picked,
// "live in 5 days" is pinned on, then the camera pushes into the frame (carried into part 3). Draft, 60 fps.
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

const FRAME = { x: 160, y: 380, w: 760, h: 475 };
const CHIPS = [{ t: 'Startup', w: 150 }, { t: 'Local business', w: 236 }, { t: 'B2B tech', w: 170 }];
const CHIP_Y = 1000, CHIP_H = 64, PICK = 1;
const chipX = (i: number) => 160 + CHIPS.slice(0, i).reduce((a, c) => a + c.w + 16, 0);

const Label: React.FC<{ x: number; y: number; text: string; o?: number; color?: string }> = ({ x, y, text, o = 1, color = C.ash }) => (
  <g opacity={o}>
    <rect x={x} y={y - 12} width={5} height={5} fill={C.signal} />
    <text x={x + 16} y={y} fontFamily={MONO} fontSize={20} letterSpacing="0.06em" fill={color}>{text}</text>
  </g>
);

const Cursor: React.FC<{ x: number; y: number; down: boolean }> = ({ x, y, down }) => (
  <g transform={`translate(${x} ${y}) scale(${down ? 1.35 : 1.5})`}>
    <path d="M0 0 L0 22 L6 17 L10 26 L14 24 L10 15 L18 15 Z" fill={C.bone} stroke={C.black} strokeWidth={1.4} strokeLinejoin="round" />
    <g transform="translate(14 26)"><rect width={96} height={26} rx={6} fill={C.signal} /><text x={48} y={18} textAnchor="middle" fontFamily={MONO} fontSize={14} fill={C.onAccent}>muzmesh</text></g>
  </g>
);

const Toolbar: React.FC<{ tool: number; o: number }> = ({ tool, o }) => (
  <g transform="translate(414 1190)" opacity={o}>
    <rect width={252} height={64} rx={32} fill={C.card} stroke={C.graphite} />
    {[0, 1, 2].map((i) => (
      <g key={i} transform={`translate(${14 + i * 80} 8)`}>
        <rect width={64} height={48} rx={24} fill={tool === i ? C.bone : 'none'} />
        <g transform="translate(22 14)" fill="none" stroke={tool === i ? C.black : C.bone} strokeWidth={2.2} strokeLinejoin="round" strokeLinecap="round">
          {i === 0 && <path d="M2 2 L2 18 L7 14 L10 21 L13 19.5 L10 13 L17 13 Z" />}
          {i === 1 && <path d="M10 1 L18 10 L10 19 L2 10 Z M10 9 L10 11" />}
          {i === 2 && <path d="M4 1 L4 19 M16 1 L16 19 M1 4 L19 4 M1 16 L19 16" />}
        </g>
      </g>
    ))}
  </g>
);

export const Brief: React.FC = () => {
  const t = useCurrentFrame() / 60;

  // cursor path (seconds -> position)
  const T = [0, 0.5, 1.3, 1.5, 2.5, 3.5, 4.2, 4.5, 5.4];
  const cx = interpolate(t, T, [90, 90, 160, 160, 920, chipX(PICK) + 118, chipX(PICK) + 118, chipX(PICK) + 118, 760], { ...k, easing: move });
  const cy = interpolate(t, T, [250, 250, 380, 380, 855, CHIP_Y + 32, CHIP_Y + 32, CHIP_Y + 32, 1120], { ...k, easing: move });
  const cursorO = at(t, 0.1, 0.4) * (1 - at(t, 5.3, 0.5));
  const down = (t >= 1.5 && t < 2.5) || (t >= 4.2 && t < 4.4);

  // the frame is drawn by dragging from its corner
  const p = at(t, 1.5, 1.0, move);
  const fw = FRAME.w * p, fh = FRAME.h * p;
  const handles = at(t, 1.5, 0.2) * (1 - at(t, 2.6, 0.4));
  const settle = at(t, 2.5, 0.5);
  const tool = t < 1.3 ? 0 : t < 3.0 ? 2 : 0;
  const tag = at(t, 1.6, 0.2) * (1 - at(t, 2.9, 0.4));

  // panel, pick, thread, pinned tag
  const panel = at(t, 2.9, 0.8);
  const pick = at(t, 4.3, 0.35);
  const thread = at(t, 4.5, 0.8, move);
  const pinned = at(t, 5.2, 0.5);
  const chipCx = chipX(PICK) + CHIPS[PICK].w / 2;

  // camera push into the frame, then the frame becomes the page
  const q = at(t, 5.7, 1.3, move);
  const z = 1 + (1080 / FRAME.w - 1) * q;
  const cam = `translate(540 ${FRAME.y + FRAME.h / 2 + (675 - (FRAME.y + FRAME.h / 2)) * q}) scale(${z}) translate(-540 ${-(FRAME.y + FRAME.h / 2)})`;
  const rest = 1 - at(t, 5.5, 0.6);
  const page = at(t, 6.9, 0.9);

  return (
    <AbsoluteFill style={{ background: C.black }}>
      <AbsoluteFill style={{ opacity: 1 - page, backgroundImage: `radial-gradient(${C.graphite} 1.6px, transparent 1.7px)`, backgroundSize: '48px 48px', backgroundPosition: '12px 3px' }} />
      <svg width={1080} height={1350} style={{ position: 'absolute', inset: 0 }}>
        {/* the frame */}
        <g transform={cam}>
          <rect x={FRAME.x} y={FRAME.y} width={fw} height={fh} rx={14} fill={C.card} fillOpacity={settle} stroke={settle > 0.5 ? C.graphite : C.signal} strokeWidth={1.5} />
          {handles > 0 && [[0, 0], [1, 0], [0, 1], [1, 1]].map(([a, b]) => (
            <rect key={`${a}${b}`} x={FRAME.x + a * fw - 6} y={FRAME.y + b * fh - 6} width={12} height={12} fill={C.bone} stroke={C.signal} strokeWidth={1.5} opacity={handles} />
          ))}
        <g opacity={pinned * (1 - page)} transform={`translate(${chipCx - 130} ${FRAME.y + FRAME.h - 26 + (1 - pinned) * 14})`}>
            <rect width={260} height={52} rx={26} fill={C.card} stroke={C.graphite} />
            <rect x={24} y={23} width={5} height={5} fill={C.signal} />
            <text x={42} y={33} fontFamily={MONO} fontSize={20} letterSpacing="0.06em" fill={C.bone}>LIVE IN 5 DAYS</text>
          </g>
        </g>
        <g opacity={rest}>
          {/* live size while dragging */}
          <g opacity={tag}>
            <rect x={FRAME.x + fw / 2 - 74} y={FRAME.y + fh + 18} width={148} height={34} rx={6} fill={C.signal} />
            <text x={FRAME.x + fw / 2} y={FRAME.y + fh + 41} textAnchor="middle" fontFamily={MONO} fontSize={20} fill={C.onAccent}>{Math.round(fw * 1.895)} × {Math.round(fh * 1.895)}</text>
          </g>
          <Label x={FRAME.x} y={FRAME.y - 22} text={pick > 0.5 ? 'LANDING PAGE · LOCAL BUSINESS' : 'LANDING PAGE'} o={settle} />

          {/* business type */}
          <g opacity={panel} transform={`translate(0 ${(1 - panel) * 18})`}>
            <Label x={FRAME.x} y={CHIP_Y - 30} text="BUSINESS TYPE" />
            {CHIPS.map((c, i) => {
              const on = i === PICK ? pick : 0;
              return (
                <g key={c.t} transform={`translate(${chipX(i)} ${CHIP_Y}) ${i === PICK && t > 4.2 && t < 4.4 ? 'translate(4 2) scale(0.97)' : ''}`}>
                  <rect width={c.w} height={CHIP_H} rx={32} fill={on > 0.5 ? C.bone : C.card} stroke={on > 0.5 ? C.bone : C.graphite} />
                  <text x={c.w / 2} y={41} textAnchor="middle" fontFamily={SANS} fontWeight={500} fontSize={28} letterSpacing="-0.01em" fill={on > 0.5 ? C.onAccent : C.bone}>{c.t}</text>
                </g>
              );
            })}
          </g>

          {/* dashed thread from the choice to the frame, then the pinned tag */}
          {Array.from({ length: 12 }, (_, i) => {
            const y = CHIP_Y - 14 - i * 12;
            return y > FRAME.y + FRAME.h + 20 ? <circle key={i} cx={chipCx} cy={y} r={3} fill={C.signal} opacity={at(thread, i / 12, 0.1, soft)} /> : null;
          })}
        </g>

        {/* full-bleed page that carries into part 3 */}
        <rect width={1080} height={1350} fill={C.raise} opacity={page} />
        <Toolbar tool={tool} o={rest * at(t, 0.2, 0.5)} />
        <g opacity={cursorO}><Cursor x={cx} y={cy} down={down} /></g>
      </svg>
      {[1.5, 2.5, 4.2, 5.2].map((s) => <Sequence key={s} from={Math.round(s * 60)}><Audio src={staticFile('sfx/mixkit-3124.wav')} volume={0.35} /></Sequence>)}
    </AbsoluteFill>
  );
};
