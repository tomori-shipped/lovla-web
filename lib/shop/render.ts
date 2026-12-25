import { FONTS } from "./fonts";
import { PAGE_H, PAGE_W, BLEED, clamp } from "./types";
import type { Book, Layer, LinesLayer, Page, Photo, PhotoLayer, ShapeLayer, Side, SwatchLayer, TextLayer, Theme } from "./types";

type Ctx = CanvasRenderingContext2D;
type Img = CanvasImageSource & { width: number; height: number };
/** The one place that says how a page looks. The editor, the flip-through and the print file all call it. */
export type Assets = {
  photo: (id: string) => Img | undefined;
  line: (id: string) => Img | undefined;
  sticker: (name: string) => Img | undefined;
  /** Line art made for one exact frame. The print server uses this. */
  cut?: (pageId: string, layerId: string) => Img | undefined;
};
export type DrawOptions = {
  theme: Theme;
  side?: Side;
  n?: number;
  /** Print: no "add a photo" frames, and artwork runs into the bleed. */
  final?: boolean;
  /** Leave one layer out while it is being typed in. */
  skip?: string;
};

export function shift(page: Page, side?: Side) {
  if (page.role === "words") return side === "R" ? 0.4 : 0;
  if (page.role === "picture") return side === "L" ? -0.2 : 0;
  return 0;
}
export function color(value: string | undefined, theme: Theme, fallback = "ink"): string {
  const v = value ?? fallback;
  return v in theme ? String(theme[v as keyof Theme]) : v;
}
const LONG = new Intl.DateTimeFormat("en-US", { month: "long", day: "numeric", year: "numeric", timeZone: "UTC" });
const MONTH = new Intl.DateTimeFormat("en-US", { month: "long", year: "numeric", timeZone: "UTC" });
export function when(iso: string | undefined, style: "long" | "month" = "long") {
  if (!iso) return "";
  const d = new Date(iso.length === 10 ? iso + "T12:00:00Z" : iso);
  return Number.isNaN(+d) ? "" : (style === "long" ? LONG : MONTH).format(d);
}
/** Names and dates stay live: change them once and every page follows. */
export function fill(text: string, book: Book, n = 0, photo?: Photo) {
  const a = book.a.trim() || "You", b = book.b.trim() || "Me";
  const odd = n % 2 === 1;
  // No date given, so don't claim one.
  if (!book.since) text = text.replace("Together since {since}", "").replace(/est\.? \{year\}/i, "{year}");
  return text.replaceAll("'", "’")
    .replaceAll("{A}", a).replaceAll("{B}", b)
    .replaceAll("{to}", odd ? b : a).replaceAll("{from}", odd ? a : b)
    .replaceAll("{n}", String(n)).replaceAll("{count}", String(book.spreads.length))
    .replaceAll("{since}", when(book.since)).replaceAll("{year}", book.since ? book.since.slice(0, 4) : String(new Date().getFullYear()))
    .replaceAll("{date}", when(photo?.taken)).replaceAll("{month}", when(photo?.taken, "month"));
}
export function mainPhoto(book: Book, page: Page): Photo | undefined {
  const spread = book.spreads.find((s) => s.words.id === page.id || s.picture.id === page.id);
  const from = spread ? spread.picture : page;
  const layer = from.layers.find((l): l is PhotoLayer => l.kind === "photo" && !!l.photoId);
  return layer && book.photos.find((p) => p.id === layer.photoId);
}

export function fontString(l: TextLayer, px: number) {
  const f = FONTS[l.font];
  const family = (l.bold && f.bold) || (l.italic && f.italic) || f.family;
  return `${px}px "${family}", "${f.family} Ext", "LB Inter", "LB Extended", "LB Extended Two", sans-serif`;
}
/**
 * Yorùbá and Igbo names use a dot under the letter (ọ, ẹ, ṣ), which few display faces include.
 * We set the plain letter in the right typeface and add the dot ourselves, so a name never changes font midway.
 */
const DOT = "\u0323";
export function plain(line: string): { text: string; dots: number[] } {
  if (!line.normalize("NFD").includes(DOT)) return { text: line, dots: [] };
  let text = ""; const dots: number[] = [];
  for (const ch of line.normalize("NFC").match(/\P{M}\p{M}*/gu) ?? []) {
    const parts = ch.normalize("NFD");
    if (parts.includes(DOT)) dots.push(text.length);
    text += parts.replace(DOT, "").normalize("NFC");
  }
  return { text, dots };
}
type Laid = { lines: string[]; size: number; lead: number; fits: boolean };
function measure(ctx: Ctx, raw: string, track: number, px: number) {
  const s = plain(raw).text;
  return ctx.measureText(s).width + (track ? track * px * Math.max(0, s.length - 1) : 0);
}
/** Wraps, then steps the size down until the words fit their box, so nothing is ever cut off in print. */
export function layText(ctx: Ctx, l: TextLayer, raw: string, ppi: number): Laid {
  const text = l.caps ? raw.toUpperCase() : raw;
  const lead = l.lead ?? 1.25;
  const cols = l.cols ?? 1;
  const width = ((l.w - (cols - 1) * 0.28) / cols) * ppi;
  let last: Laid = { lines: [], size: l.size, lead, fits: false };
  for (let k = 0; k < 16; k++) {
    const size = l.size * 0.94 ** k;
    const px = (size / 72) * ppi;
    ctx.font = fontString(l, px);
    const lines: string[] = [];
    let wide = false;
    for (const para of text.split("\n")) {
      let line = "";
      for (const word of para.split(/ +/)) {
        const next = line ? line + " " + word : word;
        if (line && measure(ctx, next, l.track ?? 0, px) > width) {
          lines.push(line);
          line = word;
        } else line = next;
        if (measure(ctx, line, l.track ?? 0, px) > width * 1.002) wide = true;
      }
      lines.push(line);
    }
    const perCol = Math.max(1, Math.floor((l.h * ppi + px * 0.25) / (px * lead)));
    last = { lines, size, lead, fits: !wide && lines.length <= perCol * cols };
    if (last.fits) return last;
  }
  return last;
}
function drawText(ctx: Ctx, l: TextLayer, raw: string, ppi: number, ink: string) {
  if (!raw.trim()) return;
  const laid = layText(ctx, l, raw, ppi);
  const px = (laid.size / 72) * ppi, step = px * laid.lead, cols = l.cols ?? 1;
  const colW = ((l.w - (cols - 1) * 0.28) / cols) * ppi;
  ctx.font = fontString(l, px);
  ctx.fillStyle = ink;
  ctx.textBaseline = "alphabetic";
  // Columns end level, the way a typesetter would leave them, and never open on a blank line.
  const columns: string[][] = [];
  if (cols > 1) {
    const rest = [...laid.lines];
    for (let c = 0; c < cols; c++) {
      while (c && rest[0] === "") rest.shift();
      columns.push(rest.splice(0, Math.ceil(rest.length / (cols - c))));
    }
  } else columns.push(laid.lines);
  const block = Math.max(...columns.map((c) => c.length)) * step;
  const top = l.valign === "middle" ? (l.h * ppi - block) / 2 : l.valign === "bottom" ? l.h * ppi - block : 0;
  columns.forEach((lines, col) => lines.forEach((line, row) => {
    const w = measure(ctx, line, l.track ?? 0, px);
    let x = col * (colW + 0.28 * ppi);
    if (l.align === "center") x += (colW - w) / 2;
    if (l.align === "right") x += colW - w;
    const y = top + row * step + step / 2 + px * 0.34;
    const { text, dots } = plain(line);
    for (const i of dots) {
      const before = ctx.measureText(text.slice(0, i)).width + (l.track ?? 0) * px * i, wide = ctx.measureText(text[i]).width;
      ctx.beginPath(); ctx.arc(x + before + wide / 2, y + px * 0.155, px * 0.052, 0, Math.PI * 2); ctx.fill();
    }
    if (l.track) {
      for (const ch of text) {
        ctx.fillText(ch, x, y);
        x += ctx.measureText(ch).width + l.track * px;
      }
    } else ctx.fillText(text, x, y);
  }));
}

/** Where a photo sits inside its frame: the part shown, in photo pixels. */
export function crop(l: Pick<PhotoLayer, "w" | "h" | "zoom" | "cx" | "cy">, iw: number, ih: number) {
  const k = Math.max(l.w / iw, l.h / ih) * Math.max(1, l.zoom);
  const sw = l.w / k, sh = l.h / k;
  return { sx: (iw - sw) * clamp(l.cx, 0, 1), sy: (ih - sh) * clamp(l.cy, 0, 1), sw, sh };
}
function box(ctx: Ctx, w: number, h: number, radius: number) {
  const r = Math.min(radius, w / 2, h / 2);
  ctx.beginPath();
  if (!r) return void ctx.rect(0, 0, w, h);
  ctx.moveTo(r, 0); ctx.arcTo(w, 0, w, h, r); ctx.arcTo(w, h, 0, h, r); ctx.arcTo(0, h, 0, 0, r); ctx.arcTo(0, 0, w, 0, r);
  ctx.closePath();
}
function stampPath(ctx: Ctx, w: number, h: number, bite: number) {
  const nx = Math.max(3, Math.round(w / (bite * 3))), ny = Math.max(3, Math.round(h / (bite * 3)));
  const sx = w / nx, sy = h / ny;
  ctx.beginPath(); ctx.moveTo(0, 0);
  for (let i = 0; i < nx; i++) { ctx.lineTo(i * sx + sx / 2 - bite, 0); ctx.arc(i * sx + sx / 2, 0, bite, Math.PI, 0, true); }
  ctx.lineTo(w, 0);
  for (let i = 0; i < ny; i++) { ctx.lineTo(w, i * sy + sy / 2 - bite); ctx.arc(w, i * sy + sy / 2, bite, -Math.PI / 2, Math.PI / 2, true); }
  ctx.lineTo(w, h);
  for (let i = nx - 1; i >= 0; i--) { ctx.lineTo(i * sx + sx / 2 + bite, h); ctx.arc(i * sx + sx / 2, h, bite, 0, Math.PI, true); }
  ctx.lineTo(0, h);
  for (let i = ny - 1; i >= 0; i--) { ctx.lineTo(0, i * sy + sy / 2 + bite); ctx.arc(0, i * sy + sy / 2, bite, Math.PI / 2, -Math.PI / 2, true); }
  ctx.closePath();
}
function drawPhoto(ctx: Ctx, page: Page, l: PhotoLayer, ppi: number, assets: Assets, o: DrawOptions) {
  let w = l.w * ppi, h = l.h * ppi;
  const frame = { ...l };
  if (l.frame === "stamp") {
    ctx.save(); ctx.shadowColor = "rgba(40,10,40,.22)"; ctx.shadowBlur = 0.06 * ppi; ctx.shadowOffsetY = 0.02 * ppi;
    ctx.fillStyle = "#fff"; stampPath(ctx, w, h, 0.05 * ppi); ctx.fill(); ctx.restore();
    const m = 0.13; ctx.translate(m * ppi, m * ppi); frame.w -= m * 2; frame.h -= m * 2;
  }
  if (l.frame === "print") {
    ctx.save(); ctx.shadowColor = "rgba(40,10,40,.25)"; ctx.shadowBlur = 0.12 * ppi; ctx.shadowOffsetY = 0.04 * ppi;
    ctx.fillStyle = "#fff"; ctx.fillRect(0, 0, w, h); ctx.restore();
    const m = 0.16; ctx.translate(m * ppi, m * ppi); frame.w -= m * 2; frame.h -= m * 2 + 0.42;
  }
  w = frame.w * ppi; h = frame.h * ppi;
  const radius = l.frame === "round" ? Math.min(w, h) / 2 : (l.radius ?? 0) * ppi;
  ctx.save();
  box(ctx, w, h, radius); ctx.clip();
  const photo = l.photoId ? assets.photo(l.photoId) : undefined;
  const cut = assets.cut?.(page.id, l.id);
  const line = l.photoId ? assets.line(l.photoId) : undefined;
  const put = (img: Img) => {
    const c = crop(frame, img.width, img.height);
    ctx.drawImage(img, c.sx, c.sy, c.sw, c.sh, 0, 0, w, h);
  };
  const ink = () => {
    ctx.fillStyle = "#fff"; ctx.fillRect(0, 0, w, h);
    if (cut) ctx.drawImage(cut, 0, 0, w, h); else if (line) put(line);
  };
  if ((l.view === "art" || l.view === "split") && (cut || line)) {
    if (l.view === "split" && photo) {
      put(photo);
      ctx.save(); ctx.beginPath(); ctx.rect(w / 2, 0, w / 2, h); ctx.clip(); ink(); ctx.restore();
    } else ink();
  } else if (photo) {
    put(photo);
    if (l.view === "mono") {
      ctx.globalCompositeOperation = "saturation"; ctx.fillStyle = "#777"; ctx.fillRect(0, 0, w, h);
      ctx.globalCompositeOperation = "source-over";
    }
  } else if (!o.final) {
    ctx.fillStyle = "#f6eff6"; ctx.fillRect(0, 0, w, h);
    ctx.fillStyle = "#8a5f8b"; ctx.textAlign = "center"; ctx.textBaseline = "middle";
    const px = clamp(w * 0.075, 0.1 * ppi, 0.24 * ppi);
    ctx.font = `${px}px "LB Inter", sans-serif`;
    ctx.fillText(w > 1.2 * ppi ? "Add a photo" : "Photo", w / 2, h / 2);
    ctx.textAlign = "left";
  }
  ctx.restore();
  if (l.frame === "line") {
    ctx.strokeStyle = "#1d1420"; ctx.lineWidth = 0.02 * ppi; box(ctx, w, h, radius); ctx.stroke();
  }
}
function star(ctx: Ctx, x: number, y: number, r: number) {
  ctx.beginPath();
  for (let i = 0; i < 10; i++) {
    const a = -Math.PI / 2 + (i * Math.PI) / 5, q = i % 2 ? r * 0.45 : r;
    ctx[i ? "lineTo" : "moveTo"](x + Math.cos(a) * q, y + Math.sin(a) * q);
  }
  ctx.closePath();
}
function drawShape(ctx: Ctx, l: ShapeLayer, ppi: number, t: Theme, label: string, pad = 0) {
  const w = l.w * ppi, h = l.h * ppi, sw = (l.sw ?? 0.012) * ppi;
  const fillC = l.fill && color(l.fill, t), strokeC = l.stroke && color(l.stroke, t);
  const paint = () => {
    if (fillC) { ctx.fillStyle = fillC; ctx.fill(); }
    if (strokeC) { ctx.strokeStyle = strokeC; ctx.lineWidth = sw; ctx.stroke(); }
  };
  switch (l.shape) {
    case "rect": box(ctx, w, h, 0); return paint();
    case "fade": {
      const g = ctx.createLinearGradient(0, 0, 0, h);
      g.addColorStop(0, "rgba(16,8,16,0)"); g.addColorStop(1, "rgba(16,8,16,.82)");
      ctx.fillStyle = g; return ctx.fillRect(0, 0, w, h);
    }
    case "oval": ctx.beginPath(); ctx.ellipse(w / 2, h / 2, w / 2, h / 2, 0, 0, Math.PI * 2); return paint();
    case "rule": ctx.beginPath(); ctx.moveTo(0, 0); ctx.lineTo(w, h > 0.02 * ppi ? h : 0); ctx.strokeStyle = strokeC ?? t.ink; ctx.lineWidth = sw; return ctx.stroke();
    case "airmail": {
      // The part that gets trimmed off is extra, so the printed border matches the one on screen.
      const b = (0.3 + pad) * ppi, s = 0.42 * ppi;
      ctx.save(); ctx.beginPath(); ctx.rect(0, 0, w, h); ctx.rect(b, b, w - 2 * b, h - 2 * b); ctx.clip("evenodd");
      for (let i = -Math.ceil(h / s) - 2, k = 0; i * s < w + h; i++, k++) {
        ctx.fillStyle = k % 4 === 0 ? t.accent : k % 4 === 2 ? t.pop : "rgba(0,0,0,0)";
        ctx.beginPath(); ctx.moveTo(i * s, h); ctx.lineTo(i * s + s, h); ctx.lineTo(i * s + s + h * 0.6, 0); ctx.lineTo(i * s + h * 0.6, 0); ctx.fill();
      }
      return ctx.restore();
    }
    case "ticket": {
      const r = 0.24 * ppi, cut = h * 0.7;
      ctx.beginPath(); ctx.moveTo(0, 0); ctx.lineTo(w, 0); ctx.lineTo(w, cut - r); ctx.arc(w, cut, r, -Math.PI / 2, Math.PI / 2, true);
      ctx.lineTo(w, h); ctx.lineTo(0, h); ctx.lineTo(0, cut + r); ctx.arc(0, cut, r, Math.PI / 2, -Math.PI / 2, true); ctx.closePath(); paint();
      ctx.setLineDash([0.07 * ppi, 0.07 * ppi]); ctx.strokeStyle = strokeC ?? t.ink; ctx.lineWidth = 0.014 * ppi;
      ctx.beginPath(); ctx.moveTo(r * 1.5, cut); ctx.lineTo(w - r * 1.5, cut); ctx.stroke(); return ctx.setLineDash([]);
    }
    case "postmark": {
      const c = strokeC ?? t.ink, R = h / 2;
      ctx.strokeStyle = c; ctx.fillStyle = c; ctx.lineWidth = 0.018 * ppi; ctx.globalAlpha = 0.8;
      for (const k of [1, 0.68]) { ctx.beginPath(); ctx.arc(R, R, R * k, 0, Math.PI * 2); ctx.stroke(); }
      const words = label.toUpperCase().split("|"), px = R * 0.2;
      ctx.font = `${px}px "LB Courier Bold", monospace`; ctx.textAlign = "center"; ctx.textBaseline = "middle";
      const arc = words[0] ?? "";
      [...arc].forEach((ch, i) => {
        const a = -Math.PI / 2 + (i - (arc.length - 1) / 2) * 0.235;
        ctx.save(); ctx.translate(R + Math.cos(a) * R * 0.84, R + Math.sin(a) * R * 0.84); ctx.rotate(a + Math.PI / 2); ctx.fillText(ch, 0, 0); ctx.restore();
      });
      const mid = (words[1] ?? "").split(" ").filter(Boolean);
      mid.forEach((m, i) => ctx.fillText(m, R, R + (i - (mid.length - 1) / 2) * px * 1.25));
      for (let i = 0; i < 4; i++) {
        ctx.beginPath(); const y0 = R * 0.55 + i * R * 0.3;
        for (let x = 2 * R; x <= w; x += 0.03 * ppi) ctx[x === 2 * R ? "moveTo" : "lineTo"](x, y0 + Math.sin((x / ppi) * 9) * 0.045 * ppi);
        ctx.stroke();
      }
      ctx.textAlign = "left"; ctx.globalAlpha = 1; return;
    }
    case "stars": {
      const n = l.n ?? 5, s = w / n;
      for (let i = 0; i < n; i++) { star(ctx, s * i + s / 2, h / 2, Math.min(s, h) * 0.44); ctx.lineJoin = "round"; paint(); }
      return;
    }
    case "heart":
      ctx.beginPath(); ctx.moveTo(w / 2, h * 0.95);
      ctx.bezierCurveTo(-w * 0.18, h * 0.52, w * 0.06, -h * 0.12, w / 2, h * 0.26);
      ctx.bezierCurveTo(w * 0.94, -h * 0.12, w * 1.18, h * 0.52, w / 2, h * 0.95); ctx.closePath(); return paint();
    case "barcode": {
      ctx.fillStyle = fillC ?? t.ink; let x = 0, k = 7;
      while (x < w) { k = (k * 31 + 17) % 97; const b = (0.012 + (k % 4) * 0.009) * ppi; ctx.fillRect(x, 0, Math.min(b, w - x), h); x += b + (0.014 + (k % 3) * 0.008) * ppi; }
      return;
    }
    case "rings":
      for (const k of [0, 1]) { ctx.beginPath(); ctx.arc(w * (0.34 + k * 0.32), h / 2, Math.min(w * 0.33, h / 2) - sw, 0, Math.PI * 2); paint(); }
      return;
    case "tape": ctx.globalAlpha = 0.72; box(ctx, w, h, 0); paint(); ctx.globalAlpha = 1; return;
    case "check": {
      const s = 0.5 * ppi; ctx.fillStyle = fillC ?? t.accent;
      for (let y = 0, j = 0; y < h; y += s, j++) for (let x = (j % 2) * s; x < w; x += 2 * s) ctx.fillRect(x, y, Math.min(s, w - x), Math.min(s, h - y));
    }
  }
}
function drawLines(ctx: Ctx, l: LinesLayer, ppi: number, t: Theme) {
  ctx.strokeStyle = color(l.color, t); ctx.globalAlpha = 0.42; ctx.lineWidth = Math.max(0.008 * ppi, 0.5);
  for (let y = l.gap; y <= l.h + 0.001; y += l.gap) { ctx.beginPath(); ctx.moveTo(0, y * ppi); ctx.lineTo(l.w * ppi, y * ppi); ctx.stroke(); }
  ctx.globalAlpha = 1;
}
function drawSwatches(ctx: Ctx, l: SwatchLayer, ppi: number, t: Theme, photo?: Photo) {
  const n = l.n ?? 5, step = (l.w * ppi) / n, r = Math.min(step * 0.4, (l.h * ppi) / (l.empty ? 2 : 4.4));
  const rows = l.empty ? 1 : 2;
  if (!l.empty && !photo?.palette?.length) return;
  for (let i = 0; i < n; i++) for (let j = 0; j < rows; j++) {
    ctx.beginPath(); ctx.arc(step * i + r + 0.02 * ppi, r + 0.02 * ppi + j * r * 2.35, r, 0, Math.PI * 2);
    const swatch = photo?.palette?.[i];
    if (!l.empty && j === 0 && swatch) { ctx.fillStyle = swatch; ctx.fill(); }
    else { ctx.fillStyle = "#fff"; ctx.fill(); ctx.strokeStyle = t.ink; ctx.lineWidth = 0.012 * ppi; ctx.stroke(); }
  }
}

export function drawPage(ctx: Ctx, book: Book, page: Page, ppi: number, assets: Assets, o: DrawOptions) {
  const { theme: t, n = 0 } = o;
  const photo = mainPhoto(book, page);
  const pad = o.final ? BLEED : 0;
  ctx.save();
  ctx.imageSmoothingEnabled = true;
  ctx.imageSmoothingQuality = "high";
  ctx.fillStyle = color(page.paper, t, "paper");
  ctx.fillRect(-pad * ppi, -pad * ppi, (PAGE_W + pad * 2) * ppi, (PAGE_H + pad * 2) * ppi);
  const dx = shift(page, o.side);
  const typed = new Set(page.layers.filter((l) => l.kind === "text" && l.role && l.text.trim()).map((l) => l.role));
  for (const l of page.layers) {
    if (l.id === o.skip) continue;
    let { x, y, w, h } = l;
    if (l.bleed && pad) {
      // Artwork that touches a paper edge continues past it, so the trim never shows white.
      if (x <= 0) { x -= pad; w += pad; }
      if (y <= 0) { y -= pad; h += pad; }
      if (l.x + l.w >= PAGE_W) w += pad;
      if (l.y + l.h >= PAGE_H) h += pad;
    }
    ctx.save();
    ctx.translate((x + (l.bleed ? 0 : dx)) * ppi, y * ppi);
    if (l.r) { ctx.translate((w / 2) * ppi, (h / 2) * ppi); ctx.rotate((l.r * Math.PI) / 180); ctx.translate((-w / 2) * ppi, (-h / 2) * ppi); }
    drawLayer(ctx, book, page, { ...l, x, y, w, h } as Layer, ppi, assets, o, typed, photo, n);
    ctx.restore();
  }
  ctx.restore();
}
function drawLayer(ctx: Ctx, book: Book, page: Page, l: Layer, ppi: number, assets: Assets, o: DrawOptions, typed: Set<string | undefined>, photo: Photo | undefined, n: number) {
  const t = o.theme;
  if (l.kind === "text") return drawText(ctx, l, fill(l.text, book, n, photo), ppi, color(l.color, t));
  if (l.kind === "photo") return drawPhoto(ctx, page, l, ppi, assets, o);
  if (l.kind === "lines") return l.unless && typed.has(l.unless) ? undefined : drawLines(ctx, l, ppi, t);
  if (l.kind === "shape") return drawShape(ctx, l, ppi, t, fill(l.text ?? "", book, n, photo), l.bleed && o.final ? BLEED : 0);
  if (l.kind === "swatches") return drawSwatches(ctx, l, ppi, t, photo);
  const img = assets.sticker(l.name);
  if (!img) return;
  const k = Math.min((l.w * ppi) / img.width, (l.h * ppi) / img.height);
  ctx.drawImage(img, (l.w * ppi - img.width * k) / 2, (l.h * ppi - img.height * k) / 2, img.width * k, img.height * k);
}
