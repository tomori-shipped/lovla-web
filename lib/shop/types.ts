/** Everything on a page is measured in inches on an 8.5 × 11 sheet. Type is in points. */
export const PAGE_W = 8.5;
export const PAGE_H = 11;
export const BLEED = 0.125;

export type Product = "coloring" | "magazine";
export type Side = "L" | "R";
/** art = becomes line art, color / mono = printed as a photo, split = half photo, half line art */
export type PhotoView = "art" | "color" | "mono" | "split";
export type FontKey =
  | "serif" | "sans" | "display" | "sturdy" | "hand" | "scribble"
  | "tall" | "fat" | "gothic" | "news" | "type" | "chunky";

type Base = {
  id: string;
  x: number; y: number; w: number; h: number;
  r?: number;
  /** Part of the template's artwork: not selectable. */
  lock?: boolean;
  /** Runs to the paper edge, so it never shifts with the binding margin. */
  bleed?: boolean;
  /** Lets the studio find a field again, e.g. "title" or "note". */
  role?: string;
};
export type TextLayer = Base & {
  kind: "text"; text: string; font: FontKey; size: number;
  lead?: number; align?: "left" | "center" | "right"; valign?: "top" | "middle" | "bottom";
  color?: string; track?: number; caps?: boolean; bold?: boolean; italic?: boolean; cols?: number;
};
export type PhotoLayer = Base & {
  kind: "photo"; photoId?: string; view: PhotoView;
  zoom: number; cx: number; cy: number; radius?: number; frame?: "line" | "stamp" | "print" | "round";
};
/** Ruled lines to write on by hand. They give way as soon as someone types a note. */
export type LinesLayer = Base & { kind: "lines"; gap: number; color?: string; unless?: string };
export type ShapeLayer = Base & {
  kind: "shape";
  shape: "rect" | "fade" | "oval" | "rule" | "airmail" | "ticket" | "postmark" | "stars" | "heart" | "barcode" | "rings" | "tape" | "check";
  fill?: string; stroke?: string; sw?: number; n?: number; text?: string;
};
export type SwatchLayer = Base & { kind: "swatches"; photoRole?: string; empty?: boolean; n?: number };
export type StickerLayer = Base & { kind: "sticker"; name: string };
export type Layer = TextLayer | PhotoLayer | LinesLayer | ShapeLayer | SwatchLayer | StickerLayer;

export type PageRole = "cover" | "back" | "words" | "picture" | "plain";
export type Page = { id: string; role: PageRole; design: string; paper: string; layers: Layer[] };
export type Spread = { id: string; words: Page; picture: Page; swap?: boolean };

export type Photo = {
  id: string; src: string; name: string; w: number; h: number;
  taken?: string; palette?: string[]; sample?: boolean;
  /** Line art that matches the whole photo. */
  line?: string;
};
export type Theme = { name: string; paper: string; tint: string; ink: string; accent: string; pop: string };
export type Book = {
  v: 2; id: string; product: Product; template: string; theme: number;
  a: string; b: string; since: string;
  cover: Page; first: Page; spreads: Spread[]; last: Page; back: Page;
  photos: Photo[];
};
export const uid = () =>
  globalThis.crypto?.randomUUID?.() ?? Math.random().toString(36).slice(2) + Date.now().toString(36);
export const clamp = (v: number, lo: number, hi: number) => Math.min(hi, Math.max(lo, v));
