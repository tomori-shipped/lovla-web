"use client";
import { useEffect, useImperativeHandle, useMemo, useRef, useState, type Ref } from "react";
import { Flip } from "@/lib/shop/flip";
import { drawPage } from "@/lib/shop/render";
import { printed, theme } from "@/lib/shop/book";
import { PAGE_W } from "@/lib/shop/types";
import type { Book } from "@/lib/shop/types";
import { useAssets } from "./assets";
import styles from "./studio.module.css";

export type FlipHandle = { go: (leaf: number) => void };
export default function FlipBook({ book, controls = true, hint, start = 0, ref, onEdit }: { book: Book; controls?: boolean; hint?: boolean; start?: number; ref?: Ref<FlipHandle>; onEdit?: (spread: number) => void }) {
  const canvas = useRef<HTMLCanvasElement>(null);
  const flip = useRef<Flip | null>(null);
  const [turned, setTurned] = useState(start);
  const pages = useMemo(() => printed(book), [book]);
  const { assets, version, ready } = useAssets(book);
  const leaves = (pages.length + 4) / 2;
  const latest = useRef({ book, pages, assets });
  useEffect(() => { latest.current = { book, pages, assets }; flip.current?.refresh(); }, [book, pages, assets, version]);

  useEffect(() => {
    if (!canvas.current) return;
    const draw = (i: number, ctx: CanvasRenderingContext2D, w: number, h: number) => {
      const { book, pages, assets } = latest.current, t = theme(book), ppi = w / PAGE_W, faces = pages.length + 4;
      if (i === 0) return drawPage(ctx, book, book.cover, ppi, assets, { theme: t });
      if (i === faces - 1) return drawPage(ctx, book, book.back, ppi, assets, { theme: t });
      if (i === 1 || i === faces - 2) { ctx.fillStyle = "#fbf9fb"; return ctx.fillRect(0, 0, w, h); }
      const p = pages[i - 2];
      drawPage(ctx, book, p.page, ppi, assets, { theme: t, side: p.side, n: p.n });
    };
    const f = new Flip(canvas.current, {
      faces: pages.length + 4, binding: "staple", draw, onMove: setTurned,
      calm: window.matchMedia("(prefers-reduced-motion: reduce)").matches,
    });
    flip.current = f;
    if (start) f.go(start);
    const nudge = hint ? setTimeout(() => f.hint(), 900) : undefined;
    return () => { clearTimeout(nudge); f.destroy(); flip.current = null; };
    // The engine is rebuilt only when the number of pages or the binding changes. Everything else repaints.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [pages.length, book.product, ready]);
  useImperativeHandle(ref, () => ({ go: (l) => flip.current?.go(l) }), []);

  const at = Math.min(turned, leaves);
  // Face 2 is page 1, so the left page of this opening is numbered 2 × turned − 2.
  const left = 2 * at - 2, right = left + 1;
  const spread = pages[left - 1]?.spread ?? pages[right - 1]?.spread;
  const where = at === 0 ? "Front cover" : at === leaves ? "Back cover" : left < 1 ? "Page 1" : right > pages.length ? `Page ${left}` : `Pages ${left} and ${right}`;
  return (
    <div className={styles.flip} role="group" aria-label="Book preview" tabIndex={0}
      onKeyDown={(e) => {
        if (e.key === "ArrowRight") { flip.current?.next(); e.preventDefault(); }
        if (e.key === "ArrowLeft") { flip.current?.prev(); e.preventDefault(); }
        if (e.key === "Home") flip.current?.go(0);
        if (e.key === "End") flip.current?.go(leaves);
      }}>
      <canvas ref={canvas} className={styles.flipCanvas} />
      {controls && (
        <div className={styles.flipBar}>
          <button type="button" className={styles.quiet} onClick={() => flip.current?.prev()} disabled={at === 0}>Back</button>
          <div className={styles.scrub}>
            <input type="range" min={0} max={leaves} value={at} aria-label="Go to page" onChange={(e) => flip.current?.go(Number(e.target.value))} />
            <span aria-live="polite">{where}</span>
          </div>
          <button type="button" className={styles.quiet} onClick={() => flip.current?.next()} disabled={at === leaves}>Next</button>
          {onEdit && <button type="button" className={styles.quiet} disabled={spread === undefined} onClick={() => spread !== undefined && onEdit(spread)}>Edit this page</button>}
        </div>
      )}
    </div>
  );
}
