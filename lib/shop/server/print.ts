import "server-only";
import path from "node:path";
import { readFile } from "node:fs/promises";
import { createCanvas, GlobalFonts, loadImage, type Canvas, type Image } from "@napi-rs/canvas";
import { PDFDocument } from "pdf-lib";
import { FONT_FILES } from "../fonts";
import { color, drawPage, type Assets } from "../render";
import { printed, theme } from "../book";
import { BLEED, PAGE_H, PAGE_W } from "../types";
import type { Book } from "../types";

export const DPI = 300;
type Pic = Canvas | Image;
let fonts = false;
function lettering() {
  if (fonts) return;
  for (const f of FONT_FILES) if (!GlobalFonts.registerFromPath(path.join(process.cwd(), "public/shop/fonts", `${f.file}.woff2`), f.family)) throw new Error(`Missing font ${f.file}`);
  fonts = true;
}
/** The model draws at about 1024 × 1536. Enlarge it, then harden the edges so lines print as solid black, not gray. */
export async function crisp(png: Buffer, wIn: number, hIn: number): Promise<Canvas> {
  const img = await loadImage(png), W = Math.round(wIn * DPI), H = Math.round(hIn * DPI), c = createCanvas(W, H), x = c.getContext("2d");
  x.imageSmoothingEnabled = true; x.imageSmoothingQuality = "high"; x.fillStyle = "#fff"; x.fillRect(0, 0, W, H); x.drawImage(img, 0, 0, W, H);
  const d = x.getImageData(0, 0, W, H), p = d.data;
  for (let i = 0; i < p.length; i += 4) { const v = (p[i] + p[i + 1] + p[i + 2]) / 3, o = v <= 96 ? 0 : v >= 176 ? 255 : ((v - 96) * 255) / 80; p[i] = p[i + 1] = p[i + 2] = o; }
  x.putImageData(d, 0, 0);
  return c;
}
export type Files = { photo: (id: string) => Promise<Buffer | undefined>; art: (key: string) => Promise<Buffer | undefined> };
export async function buildPdfs(book: Book, files: Files, cover: { w: number; h: number }) {
  lettering();
  const pics = new Map<string, Pic>(), cuts = new Map<string, Canvas>();
  const stickers = new Map<string, Pic>();
  /** Loads only what one page needs, and lets go of the last page's pictures. */
  const ready = async (page: (typeof book)["cover"]): Promise<Assets> => {
    const ids = new Set<string>();
    cuts.clear();
    for (const l of page.layers) {
      if (l.kind === "photo" && l.photoId) {
        if (l.view === "art" || l.view === "split") {
          const buf = await files.art(`${page.id}.${l.id}`);
          if (!buf) throw new Error(`Drawing missing for ${page.id}.${l.id}`);
          const inset = l.frame === "stamp" ? [0.26, 0.26] : l.frame === "print" ? [0.32, 0.74] : [0, 0];
          cuts.set(`${page.id}.${l.id}`, await crisp(buf, l.w - inset[0], l.h - inset[1]));
        }
        if (l.view !== "art") ids.add(l.photoId);
      }
      if (l.kind === "sticker" && !stickers.has(l.name)) stickers.set(l.name, await loadImage(await readFile(path.join(process.cwd(), "public/shop/stickers", `${l.name}.webp`))));
    }
    for (const k of [...pics.keys()]) if (!ids.has(k)) pics.delete(k);
    for (const id of ids) if (!pics.has(id)) { const b = await files.photo(id); if (!b) throw new Error(`Photo missing: ${id}`); pics.set(id, await loadImage(b)); }
    const as = (p?: Pic) => p as unknown as ReturnType<Assets["photo"]>;
    return { photo: (id) => as(pics.get(id)), line: () => undefined, sticker: (n) => as(stickers.get(n)), cut: (a, b) => as(cuts.get(`${a}.${b}`)) };
  };
  const t = theme(book), put = async (doc: PDFDocument, c: Canvas, wIn: number, hIn: number, quality = 93) => {
    const img = await doc.embedJpg(await c.encode("jpeg", quality)), pg = doc.addPage([wIn * 72, hIn * 72]);
    pg.drawImage(img, { x: 0, y: 0, width: wIn * 72, height: hIn * 72 });
  };
  const inside = await PDFDocument.create(), W = PAGE_W + BLEED * 2, H = PAGE_H + BLEED * 2;
  for (const p of printed(book)) {
    const assets = await ready(p.page), c = createCanvas(Math.round(W * DPI), Math.round(H * DPI)), x = c.getContext("2d") as unknown as CanvasRenderingContext2D;
    x.translate(BLEED * DPI, BLEED * DPI);
    drawPage(x, book, p.page, DPI, assets, { theme: t, side: p.side, n: p.n, final: true });
    // Line drawings stay clean at a lower setting, which keeps the longest books under storage limits.
    await put(inside, c, W, H, book.product === "coloring" && p.page.role === "picture" ? 84 : 92);
  }
  const outside = await PDFDocument.create(), c = createCanvas(Math.round(cover.w * DPI), Math.round(cover.h * DPI)), x = c.getContext("2d") as unknown as CanvasRenderingContext2D;
  const top = ((cover.h - PAGE_H) / 2) * DPI, half = (cover.w / 2) * DPI, spine = (cover.w - PAGE_W * 2 - BLEED * 2) * DPI;
  // The front's paper color runs around the spine, so a small shift in binding never shows as a stripe.
  x.fillStyle = color(book.cover.paper, t, "paper"); x.fillRect(0, 0, c.width, c.height);
  for (const [page, left, from, wide] of [[book.back, BLEED * DPI, 0, half - spine / 2], [book.cover, (cover.w - BLEED - PAGE_W) * DPI, half + spine / 2, half - spine / 2]] as const) {
    const assets = await ready(page);
    x.save(); x.beginPath(); x.rect(from, 0, wide, c.height); x.clip(); x.translate(left, top);
    drawPage(x, book, page, DPI, assets, { theme: t, final: true });
    x.restore();
  }
  await put(outside, c, cover.w, cover.h);
  for (const d of [inside, outside]) { d.setTitle(`${book.a} & ${book.b}`); d.setProducer("Lovla"); }
  return { interior: Buffer.from(await inside.save()), cover: Buffer.from(await outside.save()), pages: inside.getPageCount() };
}
