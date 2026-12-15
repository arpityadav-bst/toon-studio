import spec from "./style.json";

/** The look spec (style.json), typed. Never hard-code a look value elsewhere: read it from here. */
export const STYLE = spec;
export type Swatch = keyof typeof spec.palette;

/** A palette colour by name, or the value itself when it is already a hex colour. */
export const col = (c: Swatch | string): string => (c in spec.palette ? spec.palette[c as Swatch] : c);
