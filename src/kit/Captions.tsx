import React from "react";
import { AbsoluteFill, spring, useCurrentFrame, useVideoConfig } from "remotion";
import { STYLE } from "./style";
import { useFonts } from "./fonts";

/** Turns symbols into what is said, so captions read like the voice (CAP-02). */
const say = (t: string) => t.replace(/°C/g, " degrees").replace(/%/g, " percent").replace(/&/g, " and ");

/**
 * One word at a time, lowercase, centred at about two thirds down, white with a thin ink stroke, popping in on
 * its start frame (the reference's caption rhythm). Long words shrink to fit the safe width.
 */
export const Captions: React.FC<{ words: { text: string; start: number; end: number }[] }> = ({ words }) => {
  useFonts();
  const frame = useCurrentFrame();
  const { fps, width, height } = useVideoConfig();
  const w = words.find((x) => frame >= x.start && frame < x.end);
  if (!w) return null;
  const c = STYLE.captions;
  const k = width / 1080;
  const text = say(w.text).toLowerCase().replace(/[.,!?;:"]+$/g, "").replace(/^["]+/, "");
  const size = c.size * k;
  const fit = Math.min(1, (c.maxWidth * width) / Math.max(1, text.length * size * 0.62));
  const s = spring({ frame: frame - w.start, fps, config: { damping: 14, stiffness: 420, mass: 0.4 } });
  return (
    <AbsoluteFill style={{ justifyContent: "flex-start", alignItems: "center", paddingTop: c.y * height - size * 0.6 }}>
      <div style={{
        fontFamily: `'${c.font}', 'Baloo 2', sans-serif`, fontSize: size * fit, fontWeight: c.weight, color: c.color,
        WebkitTextStroke: `${c.stroke * k}px ${c.strokeColor}`, paintOrder: "stroke fill", letterSpacing: 0.5 * k,
        transform: `scale(${0.84 + 0.16 * s})`, whiteSpace: "nowrap",
        // a soft dark halo behind every word, so white text still reads on a pale belly, sky or cream wall
        textShadow: `0 ${3 * k}px ${10 * k}px rgba(42,29,22,0.55), 0 0 ${3 * k}px rgba(42,29,22,0.6), 0 0 ${22 * k}px rgba(42,29,22,0.5), 0 0 ${40 * k}px rgba(42,29,22,0.3)`,
      }}>{text}</div>
    </AbsoluteFill>
  );
};
