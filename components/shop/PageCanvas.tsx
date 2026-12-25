"use client";
import { useEffect, useRef } from "react";
import { drawPage } from "@/lib/shop/render";
import { theme } from "@/lib/shop/book";
import { PAGE_H, PAGE_W } from "@/lib/shop/types";
import type { Book, Page, Side } from "@/lib/shop/types";
import { useAssets } from "./assets";

export default function PageCanvas({ book, page, side, n, width, label, className }: { book: Book; page: Page; side?: Side; n?: number; width: number; label?: string; className?: string }) {
  const ref = useRef<HTMLCanvasElement>(null);
  const { assets, version } = useAssets(book);
  useEffect(() => {
    const c = ref.current;
    if (!c || width < 4) return;
    const dpr = Math.min(2, window.devicePixelRatio || 1);
    c.width = Math.round(width * dpr); c.height = Math.round((width * PAGE_H * dpr) / PAGE_W);
    const ctx = c.getContext("2d")!;
    drawPage(ctx, book, page, c.width / PAGE_W, assets, { theme: theme(book), side, n });
  }, [book, page, side, n, width, assets, version]);
  return <canvas ref={ref} className={className} style={{ width, height: (width * PAGE_H) / PAGE_W }} role="img" aria-label={label ?? "Page"} />;
}
