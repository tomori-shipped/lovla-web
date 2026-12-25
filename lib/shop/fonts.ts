import type { FontKey } from "./types";

/**
 * One family name per font file. The print server can't tell weights apart inside a family,
 * so a shared name would print the wrong one.
 */
export const FONTS: Record<FontKey, { family: string; label: string; bold?: string; italic?: string }> = {
  serif: { family: "LB Instrument", italic: "LB Instrument Italic", label: "Classic" },
  sans: { family: "LB Inter", bold: "LB Inter Bold", label: "Clean" },
  display: { family: "LB Gloock", label: "Elegant" },
  sturdy: { family: "LB Young", label: "Warm" },
  hand: { family: "LB Aurore", label: "Handwritten" },
  scribble: { family: "LB Reenie", label: "Scribble" },
  tall: { family: "LB Anton", label: "Poster" },
  fat: { family: "LB Abril", label: "Cover star" },
  gothic: { family: "LB Gothic", label: "Newspaper" },
  news: { family: "LB News", bold: "LB News Bold", italic: "LB News Italic", label: "Bookish" },
  type: { family: "LB Courier", bold: "LB Courier Bold", label: "Typewriter" },
  chunky: { family: "LB Bowlby", label: "Chunky" },
};
export const FONT_FILES: { family: string; file: string }[] = [
  { family: "LB Instrument", file: "instrument-serif-latin-400-normal" },
  { family: "LB Instrument Italic", file: "instrument-serif-latin-400-italic" },
  { family: "LB Inter", file: "inter-latin-400-normal" },
  { family: "LB Inter Bold", file: "inter-latin-600-normal" },
  { family: "LB Gloock", file: "gloock-latin-400-normal" },
  { family: "LB Young", file: "young-serif-latin-400-normal" },
  { family: "LB Aurore", file: "la-belle-aurore-latin-400-normal" },
  { family: "LB Reenie", file: "reenie-beanie-latin-400-normal" },
  { family: "LB Anton", file: "anton-latin-400-normal" },
  { family: "LB Abril", file: "abril-fatface-latin-400-normal" },
  { family: "LB Gothic", file: "unifrakturcook-latin-700-normal" },
  { family: "LB News", file: "newsreader-latin-400-normal" },
  { family: "LB News Italic", file: "newsreader-latin-400-italic" },
  { family: "LB News Bold", file: "newsreader-latin-700-normal" },
  { family: "LB Courier", file: "courier-prime-latin-400-normal" },
  { family: "LB Courier Bold", file: "courier-prime-latin-700-normal" },
  { family: "LB Bowlby", file: "bowlby-one-latin-400-normal" },
  // Letters like ł, ő and ş, in the matching typeface where one exists.
  { family: "LB Instrument Ext", file: "instrument-serif-latin-ext-400-normal" },
  { family: "LB Gloock Ext", file: "gloock-latin-ext-400-normal" },
  { family: "LB Young Ext", file: "young-serif-latin-ext-400-normal" },
  { family: "LB Anton Ext", file: "anton-latin-ext-400-normal" },
  { family: "LB Abril Ext", file: "abril-fatface-latin-ext-400-normal" },
  { family: "LB News Ext", file: "newsreader-latin-ext-400-normal" },
  { family: "LB Courier Ext", file: "courier-prime-latin-ext-400-normal" },
  // And a plain face for anything still missing.
  { family: "LB Extended", file: "inter-latin-ext-400-normal" },
  { family: "LB Extended Two", file: "inter-vietnamese-400-normal" },
];
let loading: Promise<void> | undefined;
export function loadBookFonts(base = "/shop/fonts/"): Promise<void> {
  loading ??= Promise.all(
    FONT_FILES.map(async (f) => {
      const face = new FontFace(f.family, `url(${base}${f.file}.woff2) format("woff2")`);
      try {
        document.fonts.add(await face.load());
      } catch {
        /* A missing face falls back to the next in the stack. */
      }
    }),
  ).then(() => undefined);
  return loading;
}
