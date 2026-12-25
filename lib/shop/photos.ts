import { uid } from "./types";
import type { Book, Photo } from "./types";

const OK = ["image/jpeg", "image/png", "image/webp"];
export const ACCEPT = OK.join(",");

export function openImage(src: string): Promise<HTMLImageElement> {
  return new Promise((resolve, reject) => {
    const img = new Image();
    img.onload = () => resolve(img);
    img.onerror = () => reject(new Error("That image didn't open."));
    img.src = src;
  });
}
export function shrink(img: HTMLImageElement, max: number) {
  const k = Math.min(1, max / Math.max(img.naturalWidth, img.naturalHeight));
  const c = document.createElement("canvas");
  c.width = Math.max(1, Math.round(img.naturalWidth * k)); c.height = Math.max(1, Math.round(img.naturalHeight * k));
  c.getContext("2d")!.drawImage(img, 0, 0, c.width, c.height);
  return c;
}
/** The day a photo was taken, from the camera's own record. That's how pages end up in the right order. */
export function takenAt(buf: ArrayBuffer): string | undefined {
  const v = new DataView(buf);
  if (v.byteLength < 12 || v.getUint16(0) !== 0xffd8) return;
  let p = 2;
  while (p + 4 < v.byteLength) {
    const mark = v.getUint16(p), len = v.getUint16(p + 2);
    if (mark === 0xffe1 && v.getUint32(p + 4) === 0x45786966) {
      const t = p + 10, le = v.getUint16(t) === 0x4949;
      const u16 = (o: number) => v.getUint16(o, le), u32 = (o: number) => v.getUint32(o, le);
      const find = (dir: number, tag: number) => {
        if (dir + 2 > v.byteLength) return 0;
        const n = u16(dir);
        for (let i = 0; i < n; i++) { const e = dir + 2 + i * 12; if (e + 12 > v.byteLength) return 0; if (u16(e) === tag) return e; }
        return 0;
      };
      const exif = find(t + u32(t + 4), 0x8769);
      const date = exif && find(t + u32(exif + 8), 0x9003);
      if (!date) return;
      const at = t + u32(date + 8);
      if (at + 19 > v.byteLength) return;
      const s = Array.from({ length: 19 }, (_, i) => String.fromCharCode(v.getUint8(at + i))).join("");
      const m = /^(\d{4}):(\d\d):(\d\d) (\d\d:\d\d:\d\d)$/.exec(s);
      return m && m[1] > "1980" ? `${m[1]}-${m[2]}-${m[3]}T${m[4]}Z` : undefined;
    }
    if ((mark & 0xff00) !== 0xff00 || mark === 0xffda) return;
    p += 2 + len;
  }
}
/** Five colors that stand apart, so there's something to match with pencils. */
export function paletteOf(c: HTMLCanvasElement): string[] {
  const s = document.createElement("canvas"); s.width = s.height = 56;
  const x = s.getContext("2d", { willReadFrequently: true })!;
  x.drawImage(c, 0, 0, 56, 56);
  const d = x.getImageData(0, 0, 56, 56).data;
  const bins = new Map<number, [number, number, number, number]>();
  for (let i = 0; i < d.length; i += 4) {
    const k = ((d[i] >> 4) << 8) | ((d[i + 1] >> 4) << 4) | (d[i + 2] >> 4), b = bins.get(k) ?? [0, 0, 0, 0];
    b[0] += d[i]; b[1] += d[i + 1]; b[2] += d[i + 2]; b[3]++; bins.set(k, b);
  }
  const all = [...bins.values()].map(([r, g, b, n]) => {
    const c3 = [r / n, g / n, b / n], hi = Math.max(...c3), lo = Math.min(...c3);
    return { c: c3, score: Math.sqrt(n) * (0.35 + (hi ? (hi - lo) / hi : 0)) };
  }).sort((a, b) => b.score - a.score);
  const out: number[][] = [];
  for (const gap of [72, 48, 28, 12]) for (const a of all) {
    if (out.length === 5) break;
    if (out.every((o) => Math.hypot(o[0] - a.c[0], o[1] - a.c[1], o[2] - a.c[2]) > gap)) out.push(a.c);
  }
  return out.map((o) => "#" + o.map((q) => Math.round(q).toString(16).padStart(2, "0")).join(""));
}
export async function readPhoto(file: File): Promise<{ photo: Photo; blob: Blob }> {
  if (!OK.includes(file.type)) throw new Error(`${file.name} isn't a JPG, PNG or WebP. On a Mac, open it in Preview and export it as a JPG.`);
  if (file.size > 30 * 1024 * 1024) throw new Error(`${file.name} is over 30 MB.`);
  const src = URL.createObjectURL(file);
  try {
    const img = await openImage(src);
    const taken = file.type === "image/jpeg" ? takenAt(await file.slice(0, 256 * 1024).arrayBuffer()) : undefined;
    return { blob: file, photo: { id: uid(), src, name: file.name, w: img.naturalWidth, h: img.naturalHeight, taken, palette: paletteOf(shrink(img, 400)) } };
  } catch {
    URL.revokeObjectURL(src);
    throw new Error(`${file.name} didn't open. Try saving it as a JPG first.`);
  }
}

/* ---------- drafts, kept in this browser ---------- */
const open = (name: string, version: number, up?: (db: IDBDatabase) => void) => new Promise<IDBDatabase>((resolve, reject) => {
  const r = indexedDB.open(name, version);
  r.onupgradeneeded = () => up?.(r.result);
  r.onsuccess = () => resolve(r.result); r.onerror = () => reject(r.error);
});
const wait = <T,>(r: IDBRequest<T>) => new Promise<T>((resolve, reject) => { r.onsuccess = () => resolve(r.result); r.onerror = () => reject(r.error); });
const db = () => open("lovla-book-studio-2", 1, (d) => { d.createObjectStore("books"); d.createObjectStore("photos"); });

export async function saveBlob(id: string, blob: Blob) { const d = await db(); await wait(d.transaction("photos", "readwrite").objectStore("photos").put(blob, id)); d.close(); }
export async function blobFor(p: Photo): Promise<Blob> {
  if (!p.sample) { const d = await db(); const b = await wait<Blob | undefined>(d.transaction("photos").objectStore("photos").get(p.id)); d.close(); if (b) return b; }
  return (await fetch(p.src)).blob();
}
export async function saveBook(book: Book) { const d = await db(); await wait(d.transaction("books", "readwrite").objectStore("books").put(book, "current")); d.close(); }
export async function clearDraft() { const d = await db(); const t = d.transaction(["books", "photos"], "readwrite"); t.objectStore("books").clear(); await wait(t.objectStore("photos").clear()); d.close(); }
export async function loadBook(): Promise<Book | undefined> {
  const d = await db();
  const book = await wait<Book | undefined>(d.transaction("books").objectStore("books").get("current"));
  if (!book) { d.close(); return; }
  const photos: Photo[] = [];
  for (const p of book.photos) {
    if (p.sample) { photos.push(p); continue; }
    const blob = await wait<Blob | undefined>(d.transaction("photos").objectStore("photos").get(p.id));
    if (blob) photos.push({ ...p, src: URL.createObjectURL(blob) });
  }
  d.close();
  return { ...book, photos };
}
/** Photos someone added in the first version of the studio come along to this one. */
export async function photosFromFirstStudio(): Promise<File[]> {
  const known = await indexedDB.databases?.();
  if (known && !known.some((k) => k.name === "lovla-book-studio")) return [];
  const d = await open("lovla-book-studio", 1, (x) => x.createObjectStore("drafts"));
  try {
    const old = await wait<{ photos?: { src: string; name: string; sample?: boolean }[] } | undefined>(d.transaction("drafts").objectStore("drafts").get("current"));
    const mine = (old?.photos ?? []).filter((p) => !p.sample && p.src.startsWith("data:"));
    return Promise.all(mine.map(async (p) => { const b = await (await fetch(p.src)).blob(); return new File([b], p.name, { type: b.type }); }));
  } finally { d.close(); }
}
