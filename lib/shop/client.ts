import { artFrames } from "./book";
import { crop } from "./render";
import { blobFor, openImage } from "./photos";
import type { Book } from "./types";
import type { Address } from "./order";
import { call } from "./config";

export type Pay = { copies: number; homes: 1 | 2; email: string; second?: Address; note: string };
/** Cuts the exact part of a photo that shows on the page, so the drawing lines up with what was approved. */
export async function cutArt(img: HTMLImageElement, l: Parameters<typeof crop>[0]): Promise<Blob> {
  const c = crop(l, img.naturalWidth, img.naturalHeight), k = Math.min(1, 2048 / Math.max(c.sw, c.sh)), out = document.createElement("canvas");
  out.width = Math.round(c.sw * k); out.height = Math.round(c.sh * k);
  out.getContext("2d")!.drawImage(img, c.sx, c.sy, c.sw, c.sh, 0, 0, out.width, out.height);
  return new Promise((res, rej) => out.toBlob((b) => (b ? res(b) : rej(new Error("A photo could not be prepared."))), "image/jpeg", 0.93));
}
/** Uploads the photos straight to private storage, then hands over to Stripe. */
export async function startOrder(book: Book, pay: Pay, token: string | undefined, onStep: (s: string) => void): Promise<string> {
  const headers: Record<string, string> = token ? { authorization: `Bearer ${token}` } : {};
  if (!(await call<{ open: boolean }>("/status")).open) throw new Error("Ordering opens very soon. Your book is saved on this device, so it'll be here when you come back.");
  onStep("Saving your book…");
  const plain = { ...book, photos: book.photos.map((p) => ({ ...p, src: "", line: undefined })) };
  const made = await call<{ order: string; key: string; uploads: { path: string; url: string; kind: "photo" | "art"; id: string }[] }>("/orders", { book: plain, ...pay }, headers);
  const images = new Map<string, HTMLImageElement>(), blobs = new Map<string, Blob>(), frames = new Map(artFrames(book).map((f) => [`${f.page.id}.${f.layer.id}`, f.layer]));
  let done = 0;
  const send = async (u: (typeof made.uploads)[number]) => {
    const layer = u.kind === "art" ? frames.get(u.id) : undefined, id = u.kind === "photo" ? u.id : layer?.photoId, photo = book.photos.find((p) => p.id === id);
    if (!photo) return;
    if (!blobs.has(photo.id)) blobs.set(photo.id, await blobFor(photo));
    let body = blobs.get(photo.id)!;
    if (layer) {
      if (!images.has(photo.id)) images.set(photo.id, await openImage(photo.src));
      const inset = layer.frame === "stamp" ? { ...layer, w: layer.w - 0.26, h: layer.h - 0.26 } : layer.frame === "print" ? { ...layer, w: layer.w - 0.32, h: layer.h - 0.74 } : layer;
      body = await cutArt(images.get(photo.id)!, inset);
    }
    const r = await fetch(u.url, { method: "PUT", headers: { "content-type": body.type || "image/jpeg" }, body });
    if (!r.ok) throw new Error(`${photo.name} didn't upload. Check your connection and try again.`);
    onStep(`Uploading photos, ${++done} of ${made.uploads.length}…`);
  };
  const queue = [...made.uploads];
  await Promise.all(Array.from({ length: 4 }, async () => { for (let u = queue.shift(); u; u = queue.shift()) await send(u); }));
  onStep("Opening payment…");
  return (await call<{ url: string }>(`/orders/${made.key}/pay`, {}, headers)).url;
}
