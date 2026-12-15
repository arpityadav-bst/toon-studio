import React from "react";
import { AbsoluteFill, interpolate, spring, useCurrentFrame, useVideoConfig } from "remotion";
import { STYLE } from "./style";
import { useFonts } from "./fonts";

const ink = STYLE.captions.strokeColor;
const font = `'${STYLE.captions.font}', 'Baloo 2', sans-serif`;

/** "SLOW MOTION" tag with a clock icon, top left of centre, while the spin on screen is slowed (MOT-04). */
export const SlowMoTag: React.FC<{ from: number; to: number; label?: string }> = ({ from, to, label = "SLOW MOTION" }) => {
  useFonts();
  const frame = useCurrentFrame();
  const { width } = useVideoConfig();
  if (frame < from || frame > to) return null;
  const k = width / 1080;
  const o = interpolate(frame, [from, from + 8, to - 6, to], [0, 1, 1, 0], { extrapolateLeft: "clamp", extrapolateRight: "clamp" });
  return (
    <AbsoluteFill style={{ alignItems: "flex-start", justifyContent: "flex-start", padding: `${250 * k}px 0 0 ${190 * k}px`, opacity: o }}>
      <div style={{ display: "flex", alignItems: "center", gap: 16 * k }}>
        <svg width={50 * k} height={50 * k} viewBox="0 0 54 54">
          <circle cx={27} cy={27} r={22} fill="#ffffff" stroke={ink} strokeWidth={5} />
          <path d="M27 14 V27 L36 33" stroke={ink} strokeWidth={5} fill="none" strokeLinecap="round" />
        </svg>
        <div style={{ fontFamily: font, fontSize: 46 * k, fontWeight: 900, letterSpacing: 3 * k, color: "#ffffff", WebkitTextStroke: `${6 * k}px ${ink}`, paintOrder: "stroke fill" }}>{label}</div>
      </div>
    </AbsoluteFill>
  );
};

/** End card: a big bold yellow word with a dark outline at the top (the reference's closing title). */
export const EndCard: React.FC<{ from: number; title: string; sub?: string }> = ({ from, title, sub }) => {
  useFonts();
  const frame = useCurrentFrame();
  const { fps, width } = useVideoConfig();
  if (frame < from) return null;
  const k = width / 1080;
  const s = spring({ frame: frame - from, fps, config: { damping: 10, stiffness: 160, mass: 0.6 } });
  return (
    <AbsoluteFill style={{ alignItems: "center", justifyContent: "flex-start", paddingTop: 260 * k }}>
      <div style={{ fontFamily: font, fontSize: 132 * k, fontWeight: 900, color: "#f6c91f", WebkitTextStroke: `${12 * k}px ${ink}`, paintOrder: "stroke fill", transform: `scale(${s})`, textAlign: "center", lineHeight: 1.02, maxWidth: 0.9 * width }}>{title}</div>
      {sub ? <div style={{ fontFamily: font, fontSize: 54 * k, fontWeight: 900, color: "#ffffff", WebkitTextStroke: `${7 * k}px ${ink}`, paintOrder: "stroke fill", opacity: s, marginTop: 18 * k }}>{sub}</div> : null}
    </AbsoluteFill>
  );
};
