import { templateFor, T, page } from "./templates";
import { uid, clamp } from "./types";
import type { Book, Layer, Page, Photo, PhotoLayer, Side, Spread, Theme } from "./types";

/** Eight pictures is the shortest coloring book we make. */
export const MIN_SPREADS = 8;
/** A glued paperback needs at least 32 pages to have a spine. */
const PAPERBACK_MIN = 32;
export const MAX_SPREADS = 30;
export const LAUNCH_SPREADS = 12;

const slots = (p: Page) => p.layers.filter((l): l is PhotoLayer => l.kind === "photo");
export const theme = (book: Book): Theme => {
  const all = templateFor(book.template).themes;
  return all[book.theme] ?? all[0];
};
export function makeSpread(template: string, i: number, words?: string, picture?: string): Spread {
  const t = templateFor(template);
  const entry = t.entries[i % t.entries.length];
  let w = t.words.find((d) => d.key === words);
  if (!w) {
    if (entry.items || entry.title === "Classifieds") w = t.words.find((d) => d.key === "facts" || d.key === "classifieds");
    else if (entry.ask.startsWith("“") || entry.title === "Headline of the month") w = t.words.find((d) => d.key === "quote");
    // Magazines set one article per page. Coloring books change layout every third spread, for rhythm.
    w ??= t.product === "magazine" ? t.words[0] : t.words[i % 3 === 2 ? 1 % t.words.length : 0];
  }
  const p = t.pictures.find((d) => d.key === picture) ?? t.pictures[0];
  return { id: uid(), words: w.make(entry, i), picture: p.make(entry, i) };
}
export function newBook(template: string, o: Partial<Pick<Book, "a" | "b" | "since" | "theme">> = {}, count = LAUNCH_SPREADS): Book {
  const t = templateFor(template);
  const max = t.product === "magazine" ? t.entries.length : count;
  return {
    v: 2, id: uid(), product: t.product, template, theme: o.theme ?? 0, a: o.a ?? "", b: o.b ?? "", since: o.since ?? "",
    cover: t.cover(), first: t.first(), last: t.last(), back: t.back(),
    spreads: Array.from({ length: clamp(max, 1, MAX_SPREADS) }, (_, i) => makeSpread(template, i)), photos: [],
  };
}
/** Fills the book in date order. The first photo, or the one picked as favorite, goes on the cover. */
export function pour(book: Book, photos: Photo[], favorite?: string): Book {
  if (!photos.length) return { ...book, photos };
  const order = [...photos].sort((x, y) => (x.taken ?? "9").localeCompare(y.taken ?? "9"));
  const cover = order.find((p) => p.id === favorite) ?? order[0];
  const t = templateFor(book.template);
  let spreads = book.spreads;
  const perSpread = (s: Spread) => Math.max(1, slots(s.picture).length);
  const want = t.product === "coloring" ? clamp(order.length, MIN_SPREADS, MAX_SPREADS) : spreads.length;
  spreads = spreads.slice(0, want);
  while (spreads.length < want) spreads = [...spreads, makeSpread(book.template, spreads.length)];
  let k = 0;
  const next = () => (t.product === "coloring" ? order[k++] : order[k++ % order.length]);
  const put = (p: Page, ids: (string | undefined)[]): Page => {
    let j = 0;
    return { ...p, layers: p.layers.map((l) => (l.kind === "photo" ? { ...l, photoId: ids[j++ % Math.max(1, ids.length)] } : l)) };
  };
  spreads = spreads.map((s) => {
    const ids = Array.from({ length: perSpread(s) }, () => next()?.id);
    return { ...s, picture: put(s.picture, ids), words: put(s.words, [ids[0]]) };
  });
  const first4 = [cover, ...order.filter((p) => p !== cover)].slice(0, 4).map((p) => p.id);
  return { ...book, photos, spreads, cover: put(book.cover, first4) };
}

/** Page order as printed. In a bound book page 1 is on the right, so every spread lands left then right. */
export type Printed = { page: Page; side: Side; n: number; spread?: number };
export function printed(book: Book): Printed[] {
  const out: Printed[] = [{ page: book.first, side: "R", n: 0 }];
  book.spreads.forEach((s, i) => {
    const [l, r] = s.swap ? [s.picture, s.words] : [s.words, s.picture];
    out.push({ page: l, side: "L", n: i + 1, spread: i }, { page: r, side: "R", n: i + 1, spread: i });
  });
  if (book.product === "coloring") {
    // Short books repeat pictures at the end, so each person gets one to color. It costs no extra drawing.
    for (let i = 0; i < repeats(book); i++) {
      const s = book.spreads[i % book.spreads.length], n = (i % book.spreads.length) + 1;
      out.push({ page: againPage(i, book), side: "L", n }, { page: s.picture, side: "R", n, spread: n - 1 });
    }
  } else {
    // Stapled magazines come in fours.
    const notes = (8 - ((out.length + 1) % 4)) % 4;
    for (let i = 0; i < notes; i++) out.push({ page: notesPage(i), side: out.length % 2 ? "L" : "R", n: 0 });
  }
  out.push({ page: book.last, side: out.length % 2 ? "L" : "R", n: 0 });
  return out;
}
/** How many pictures a short book prints a second time. */
export const repeats = (book: Book) => (book.product === "coloring" ? Math.max(0, PAPERBACK_MIN / 2 - 1 - book.spreads.length) : 0);
const agains = new Map<string, Page>();
function againPage(i: number, book: Book): Page {
  const who = i % 2 ? "{A}" : "{B}", key = `${i}-${book.template}`;
  let p = agains.get(key);
  if (!p) {
    p = { ...page("words", "again", "tint", [
      T("Round two", 0.8, 1.15, 6.5, 2.15, { size: 84, lead: 0.92, valign: "bottom" }),
      T(`This one is ${who}'s. Same picture, your colors. Then hold them side by side.`, 0.8, 3.5, 5.6, 1, { size: 19, italic: true, lead: 1.25 }),
      { id: "l", kind: "lines", x: 0.8, y: 4.9, w: 6.4, h: 4.6, gap: 0.43, lock: true },
    ]), id: `again-${i}` };
    agains.set(key, p);
  }
  return p;
}
const notePages: Page[] = [];
function notesPage(i: number): Page {
  return (notePages[i] ??= {
    ...page("plain", "notes", "paper", [
      T(i ? "And one more thing" : "Notes for next time", 0.9, 0.85, 6.6, 0.8, { font: "news", bold: true, size: 26 }),
      { id: "l", kind: "lines", x: 0.9, y: 1.7, w: 6.7, h: 8, gap: 0.5, lock: true },
    ]),
    id: `notes-${i}`,
  });
}
export const pageCount = (book: Book) => printed(book).length;

/** A drawing whose other side is also a drawing: markers can show through. */
export function backToBack(book: Book) {
  const p = printed(book);
  return p.some((x, i) => i % 2 === 0 && x.page.role === "picture" && p[i + 1]?.page.role === "picture") && book.product === "coloring";
}
export function allPages(book: Book) {
  return [book.cover, book.first, ...book.spreads.flatMap((s) => [s.words, s.picture]), book.last, book.back];
}
export function patchPage(book: Book, id: string, fn: (p: Page) => Page): Book {
  const go = (p: Page) => (p.id === id ? fn(p) : p);
  return { ...book, cover: go(book.cover), first: go(book.first), last: go(book.last), back: go(book.back), spreads: book.spreads.map((s) => ({ ...s, words: go(s.words), picture: go(s.picture) })) };
}
export const patchLayer = (book: Book, pageId: string, layerId: string, patch: Partial<Layer>) =>
  patchPage(book, pageId, (p) => ({ ...p, layers: p.layers.map((l) => (l.id === layerId ? ({ ...l, ...patch } as Layer) : l)) }));

/** Swaps a page's layout and carries over what the person already did to it. */
export function relayout(book: Book, i: number, part: "words" | "picture", key: string): Book {
  const old = book.spreads[i][part];
  const fresh = makeSpread(book.template, i, part === "words" ? key : undefined, part === "picture" ? key : undefined)[part];
  const text = new Map(old.layers.flatMap((l) => (l.kind === "text" && l.role ? [[l.role, l.text] as const] : [])));
  const had = slots(old);
  let j = 0;
  const layers = fresh.layers.map((l) => {
    if (l.kind === "text" && l.role && text.has(l.role)) return { ...l, text: text.get(l.role)! };
    if (l.kind === "photo") {
      const from = had[j++];
      return { ...l, photoId: from?.photoId ?? (j === 1 ? slots(book.spreads[i].picture)[0]?.photoId : undefined) };
    }
    return l;
  });
  const extra = old.layers.filter((l) => l.role === "added");
  return { ...book, spreads: book.spreads.map((s, k) => (k === i ? { ...s, [part]: { ...fresh, id: old.id, layers: [...layers, ...extra] } } : s)) };
}
/** Every frame that has to become line art, cover included. */
export function artFrames(book: Book) {
  return [book.cover, ...book.spreads.map((s) => s.picture)].flatMap((p) =>
    slots(p).filter((l) => l.view === "art" || l.view === "split").map((layer) => ({ page: p, layer })));
}
/** One photo in frames of different shapes needs one conversion per shape, so count what will be billed. */
export function conversions(book: Book) {
  const cover = artFrames({ ...book, spreads: [] }).length ? 1 : 0;
  return cover + artFrames({ ...book, cover: { ...book.cover, layers: [] } }).length;
}
export type Issue = { spread?: number; text: string; stops: boolean };
export function problems(book: Book): Issue[] {
  const out: Issue[] = [];
  if (!book.a.trim() || !book.b.trim()) out.push({ text: "Add both names.", stops: true });
  if (slots(book.cover).some((l) => !l.photoId)) out.push({ text: "Pick a photo for the cover.", stops: true });
  if (book.product === "coloring" && book.spreads.length < MIN_SPREADS) out.push({ text: `A coloring book needs at least ${MIN_SPREADS} pictures.`, stops: true });
  book.spreads.forEach((s, i) => {
    if (slots(s.picture).some((l) => !l.photoId)) out.push({ spread: i, text: `Spread ${i + 1} still needs a photo.`, stops: true });
  });
  for (const p of book.photos) {
    if (Math.min(p.w, p.h) < 700 && allPages(book).some((g) => slots(g).some((l) => l.photoId === p.id)))
      out.push({ text: `${p.name} is small and may print soft.`, stops: false });
  }
  return out;
}

const HEX = /^#[0-9a-f]{3,8}$/i, KEYS = new Set(["paper", "tint", "ink", "accent", "pop"]);
/** The server never trusts a book as sent. This keeps known fields, in range, and drops the rest. */
export function sanitize(input: unknown): Book {
  const b = input as Book;
  if (!b || b.v !== 2 || !Array.isArray(b.spreads) || b.spreads.length < 1 || b.spreads.length > MAX_SPREADS) throw new Error("This book could not be read.");
  const t = templateFor(String(b.template));
  const str = (v: unknown, max: number) => String(v ?? "").slice(0, max);
  const num = (v: unknown, lo: number, hi: number, d = 0) => (Number.isFinite(Number(v)) ? clamp(Number(v), lo, hi) : d);
  const col = (v: unknown) => (typeof v === "string" && (HEX.test(v) || KEYS.has(v)) ? v : undefined);
  const layer = (l: Layer): Layer => {
    const o = { ...l } as Layer & Record<string, unknown>;
    o.id = str(l.id, 60); o.x = num(l.x, -4, 12); o.y = num(l.y, -4, 15); o.w = num(l.w, 0, 12, 1); o.h = num(l.h, 0, 15, 1); o.r = num(l.r, -360, 360);
    if (l.kind === "text") { o.text = str(l.text, 4000); o.size = num(l.size, 5, 400, 14); }
    if (l.kind === "photo") { o.zoom = num(l.zoom, 1, 6, 1); o.cx = num(l.cx, 0, 1, 0.5); o.cy = num(l.cy, 0, 1, 0.5); o.photoId = l.photoId && str(l.photoId, 60); }
    if (l.kind === "sticker") o.name = str(l.name, 40).replace(/[^a-z-]/g, "");
    if ("color" in o) o.color = col(o.color); if ("fill" in o) o.fill = col(o.fill); if ("stroke" in o) o.stroke = col(o.stroke);
    return o as Layer;
  };
  const pg = (p: Page): Page => ({ id: str(p.id, 60), role: p.role, design: str(p.design, 40), paper: col(p.paper) ?? "paper", layers: (p.layers ?? []).slice(0, 80).map(layer) });
  return {
    v: 2, id: str(b.id, 60), product: t.product, template: t.key, theme: num(b.theme, 0, t.themes.length - 1), a: str(b.a, 40), b: str(b.b, 40), since: /^\d{4}-\d\d-\d\d$/.test(b.since) ? b.since : "",
    cover: pg(b.cover), first: pg(b.first), last: pg(b.last), back: pg(b.back),
    spreads: b.spreads.map((s) => ({ id: str(s.id, 60), swap: !!s.swap, words: pg(s.words), picture: pg(s.picture) })),
    photos: (b.photos ?? []).slice(0, 120).map((p) => ({ id: str(p.id, 60), src: "", name: str(p.name, 120), w: num(p.w, 1, 30000, 1), h: num(p.h, 1, 30000, 1), taken: p.taken ? str(p.taken, 30) : undefined, palette: (p.palette ?? []).filter((c) => HEX.test(c)).slice(0, 5) })),
  };
}
export const usesPhotos = (book: Book) => new Set(allPages(book).flatMap((p) => p.layers.flatMap((l) => (l.kind === "photo" && l.photoId ? [l.photoId] : []))));
