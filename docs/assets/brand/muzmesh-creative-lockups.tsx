// Still: four ways to lock "creative" to the wordmark. Draft for review.
import React from 'react';
import { AbsoluteFill } from 'remotion';
import { getBoundingBox } from '@remotion/paths';
import '@fontsource-variable/inter-tight';
import '@fontsource-variable/jetbrains-mono';
import { WORDMARK_D } from './wordmark';

const MONO = '"JetBrains Mono Variable", monospace';
const B = getBoundingBox(WORDMARK_D);

const Row: React.FC<{ i: number; name: string; kind: 'under' | 'raised' | 'after' | 'divider' }> = ({ i, name, kind }) => {
  const wide = kind === 'after' || kind === 'divider';
  const W = 580;
  const s = W / (B.x2 - B.x1);
  const mH = 1118 * s;
  const stop = mH * 0.27;
  const logoW = W + 9 + stop;
  const size = 28, track = size * 0.06;
  const textW = 8 * size * 0.6 + 7 * track;
  const extra = kind === 'after' ? 26 + textW : kind === 'divider' ? 58 + textW : 0;
  const x = (1080 - logoW - (wide ? extra : 0)) / 2;
  const base = 188;
  const end = x + logoW;
  const T = (p: { x: number; y: number; anchor?: 'end' }) => (
    <text x={p.anchor ? p.x + track : p.x} y={p.y} textAnchor={p.anchor} fontFamily={MONO} fontSize={size} letterSpacing={track} fill={kind === 'after' || kind === 'divider' ? '#77777C' : '#F4F4F1'}>CREATIVE</text>
  );
  return (
    <svg width={1080} height={337} style={{ position: 'absolute', top: i * 337.5, borderTop: i ? '1px solid #2C2C35' : 'none' }}>
      <text x={48} y={52} fontFamily={MONO} fontSize={20} letterSpacing={1.2} fill="#77777C">{name}</text>
      <path d={WORDMARK_D} fill="#F4F4F1" transform={`translate(${x - B.x1 * s} ${base}) scale(${s})`} />
      <rect x={x + W + 9} y={base - stop} width={stop} height={stop} fill="#F2580F" />
      {kind === 'under' && <T x={end} y={base + 46} anchor="end" />}
      {kind === 'raised' && <T x={end} y={base + B.y1 * s - 16} anchor="end" />}
      {kind === 'after' && <T x={end + 26} y={base} />}
      {kind === 'divider' && <><rect x={end + 28} y={base - mH} width={2} height={mH} fill="#2C2C35" /><T x={end + 58} y={base - mH / 2 + size * 0.36} /></>}
    </svg>
  );
};

export const Lockups: React.FC = () => (
  <AbsoluteFill style={{ background: '#000000' }}>
    <Row i={0} name="A · TUCKED UNDER" kind="under" />
    <Row i={1} name="B · RAISED" kind="raised" />
    <Row i={2} name="C · SAME LINE" kind="after" />
    <Row i={3} name="D · DIVIDER" kind="divider" />
  </AbsoluteFill>
);
