import { continueRender, delayRender, staticFile } from "remotion";

// Fonts are bundled locally (SIL Open Font License, via @fontsource) so renders never
// depend on a network font service.
const FACES: Array<[string, string, string, string]> = [
  ["Cormorant Garamond", "fonts/cormorant-garamond-latin-400-normal.woff2", "400", "normal"],
  ["Cormorant Garamond", "fonts/cormorant-garamond-latin-500-normal.woff2", "500", "normal"],
  ["Cormorant Garamond", "fonts/cormorant-garamond-latin-600-normal.woff2", "600", "normal"],
  ["Cormorant Garamond", "fonts/cormorant-garamond-latin-400-italic.woff2", "400", "italic"],
  ["Cormorant Garamond", "fonts/cormorant-garamond-latin-500-italic.woff2", "500", "italic"],
  ["Montserrat", "fonts/montserrat-latin-300-normal.woff2", "300", "normal"],
  ["Montserrat", "fonts/montserrat-latin-400-normal.woff2", "400", "normal"],
  ["Montserrat", "fonts/montserrat-latin-500-normal.woff2", "500", "normal"],
];

let started = false;

export const loadFonts = () => {
  if (started || typeof document === "undefined") return;
  started = true;
  const handle = delayRender("Loading fonts");
  Promise.all(
    FACES.map(([family, file, weight, style]) => {
      const face = new FontFace(family, `url(${staticFile(file)}) format('woff2')`, { weight, style });
      (document.fonts as unknown as { add: (f: FontFace) => void }).add(face);
      return face.load();
    }),
  )
    .then(() => continueRender(handle))
    .catch((err) => {
      console.error("Font loading failed", err);
      continueRender(handle);
    });
};
