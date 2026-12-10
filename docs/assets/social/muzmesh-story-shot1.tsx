// Storyboard shot 1 (0-2 s): four squares slide in, fill, and lock into one. Draft experiment.
import React from 'react';
import { AbsoluteFill, Easing, interpolate, useCurrentFrame } from 'remotion';

const C = { bg: '#141418', bone: '#F4F4F1', ash: '#77777C', signal: '#F2580F' };
const CX = 540, CY = 675;
const k = { extrapolateLeft: 'clamp', extrapolateRight: 'clamp' } as const;
const move = Easing.bezier(0.7, 0, 0.2, 1);
const out = Easing.bezier(0.16, 1, 0.3, 1);

// start offset -> 2x2 offset (centres, px from middle)
const SQ = [
  { from: [-330, -420], to: [-80, -80] },
  { from: [320, -380], to: [80, -80] },
  { from: [-220, 300], to: [-80, 80] },
  { from: [290, 440], to: [80, 80] },
];

export const Open: React.FC = () => {
  const f = useCurrentFrame();
  const guides = interpolate(f, [-8, 18], [0, 1], { ...k, easing: out });
  const lock = interpolate(f, [43, 55], [0, 1], { ...k, easing: move });
  const calm = 1 - lock;
  const push = interpolate(f, [0, 59], [1.06, 1], k);
  return (
    <AbsoluteFill style={{ background: C.bg }}>
      <svg width={1080} height={1350} style={{ scale: String(push) }}>
        <g stroke={C.ash} strokeWidth={1.5} opacity={0.75 * (1 - 0.7 * lock)}>
          <line x1={CX} y1={CY - 640 * guides} x2={CX} y2={CY + 640 * guides} />
          <line x1={CX - 500 * guides} y1={CY} x2={CX + 500 * guides} y2={CY} />
        </g>
        <g stroke={C.ash} strokeWidth={1} strokeDasharray="6 10" opacity={interpolate(f, [20, 32], [0, 0.55], k) * calm}>
          {[-150, -10, 10, 150].map((d) => <line key={`h${d}`} x1={0} y1={CY + d} x2={1080} y2={CY + d} />)}
          {[-150, -10, 10, 150].map((d) => <line key={`v${d}`} x1={CX + d} y1={0} x2={CX + d} y2={1350} />)}
        </g>
        {SQ.map((s, i) => {
          const t = interpolate(f, [4 + i * 2, 28 + i * 2], [0, 1], { ...k, easing: move });
          const fill = interpolate(f, [31 + i * 3, 37 + i * 3], [0, 1], { ...k, easing: out });
          const size = interpolate(lock, [0, 1], [140, 80]);
          const ox = interpolate(t, [0, 1], [s.from[0], s.to[0]]);
          const oy = interpolate(t, [0, 1], [s.from[1], s.to[1]]);
          // lock: gaps close, four squares become one
          const x = CX + interpolate(lock, [0, 1], [ox, Math.sign(s.to[0]) * 40]) - size / 2;
          const y = CY + interpolate(lock, [0, 1], [oy, Math.sign(s.to[1]) * 40]) - size / 2;
          return (
            <g key={i}>
              <rect x={x} y={y} width={size} height={size} fill="none" stroke={C.bone} strokeWidth={2} opacity={0.7 * calm} />
              <rect x={x + (size * (1 - fill)) / 2} y={y + (size * (1 - fill)) / 2} width={size * fill + (lock > 0.98 ? 1 : 0)} height={size * fill + (lock > 0.98 ? 1 : 0)} fill={C.signal} />
              {[[0, 0], [1, 0], [0, 1], [1, 1]].map(([a, b]) => (
                <rect key={`${a}${b}`} x={x + a * size - 5} y={y + b * size - 5} width={10} height={10} fill={C.signal} opacity={calm} />
              ))}
            </g>
          );
        })}
      </svg>
    </AbsoluteFill>
  );
};
