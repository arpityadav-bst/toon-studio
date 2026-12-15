import { useState } from "react";
import { cancelRender, continueRender, delayRender, staticFile } from "remotion";

/** Bundled OFL fonts (CAP-01): Nunito 900 for Latin, Baloo 2 800 for Devanagari. The render waits until loaded. */
const FONTS: [string, string, string][] = [
  ["Nunito", "fonts/nunito-latin-900-normal.woff", "900"],
  ["Nunito", "fonts/nunito-latin-ext-900-normal.woff", "900"],
  ["Baloo 2", "fonts/baloo-2-latin-800-normal.woff", "800"],
  ["Baloo 2", "fonts/baloo-2-devanagari-800-normal.woff", "800"],
];
let loading: Promise<void> | null = null;

export const useFonts = () => {
  const [handle] = useState(() => (loading ? null : delayRender("fonts")));
  if (!loading) {
    loading = Promise.all(FONTS.map(async ([family, file, weight]) => {
      const f = new FontFace(family, `url(${staticFile(file)})`, { weight });
      await f.load();
      document.fonts.add(f);
    })).then(() => undefined);
    // A missing font fails the render loudly: a fallback font would change every caption and label.
    loading
      .then(() => { if (handle !== null) continueRender(handle); })
      .catch((e) => cancelRender(new Error(`fonts failed to load: ${String(e)}`)));
  }
};

/** Resolves once the bundled fonts are in document.fonts (for canvas text such as Label). */
export const fontsLoaded = () => loading ?? document.fonts.ready.then(() => undefined);
