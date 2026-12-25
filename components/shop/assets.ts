"use client";
import { useEffect, useMemo, useState } from "react";
import type { Book } from "@/lib/shop/types";
import type { Assets } from "@/lib/shop/render";
import { loadBookFonts } from "@/lib/shop/fonts";
import { openImage, shrink } from "@/lib/shop/photos";
import { asset } from "@/lib/shop/config";

export const STICKERS = ["original-love", "big-hug", "heart-hug", "sleepy-coffee", "french-artist", "beach-day", "cool-peace", "food-coma"];
const pictures = new Map<string, HTMLCanvasElement | null>();
const waiting = new Set<() => void>();
let fontsReady = false;
let beat = 0;
const tell = () => { beat++; waiting.forEach((f) => f()); };

function want(src: string, max = 1500) {
  if (pictures.has(src)) return pictures.get(src) ?? undefined;
  pictures.set(src, null);
  openImage(src.startsWith("/") ? asset(src) : src).then((img) => { pictures.set(src, shrink(img, max)); tell(); }, () => undefined);
}
/** Images and lettering load once and are shared by every page on screen. `version` changes when more arrive. */
export function useAssets(book: Pick<Book, "photos">): { assets: Assets; version: number; ready: boolean } {
  const [version, setVersion] = useState(beat);
  useEffect(() => {
    const f = () => setVersion(beat);
    waiting.add(f);
    if (!fontsReady) loadBookFonts(asset("/shop/fonts/")).then(() => { fontsReady = true; tell(); });
    return () => { waiting.delete(f); };
  }, []);
  const photos = book.photos;
  const assets = useMemo<Assets>(() => {
    const byId = new Map(photos.map((p) => [p.id, p]));
    return {
      photo: (id) => { const p = byId.get(id); return p && want(p.src); },
      line: (id) => { const p = byId.get(id); return p?.line ? want(p.line) : undefined; },
      sticker: (name) => want(`/shop/stickers/${name}.webp`, 700),
    };
  }, [photos]);
  return { assets, version, ready: fontsReady };
}
