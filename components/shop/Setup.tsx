"use client";
import { useRef, useState } from "react";
import { ACCEPT } from "@/lib/shop/photos";
import { MAX_SPREADS, MIN_SPREADS, pageCount, repeats } from "@/lib/shop/book";
import { templateFor } from "@/lib/shop/templates";
import { asset } from "@/lib/shop/config";
import type { Book, Photo } from "@/lib/shop/types";
import PageCanvas from "./PageCanvas";
import { useWidth } from "./Gallery";
import styles from "./studio.module.css";

export type SetupProps = {
  book: Book; favorite?: string; busy: number; error?: string;
  onChange: (patch: Partial<Book>) => void; onFiles: (files: File[]) => void; onRemove: (id: string) => void;
  onFavorite: (id: string) => void; onSamples: () => void; onApp: () => void; onDone: () => void; laid: boolean;
};
export const photoSrc = (p: Photo) => (p.src.startsWith("/") ? asset(p.src) : p.src);
export default function Setup(p: SetupProps) {
  const { book } = p, t = templateFor(book.template), input = useRef<HTMLInputElement>(null);
  const [over, setOver] = useState(false);
  const [ref, w] = useWidth<HTMLDivElement>();
  const n = book.photos.length, spreads = book.spreads.length;
  const size = book.product === "magazine" ? `${pageCount(book)} pages` : `${spreads} pictures, ${pageCount(book)} pages${repeats(book) ? `. ${repeats(book)} are printed twice, so you each get one to color` : ""}`;
  const need = book.spreads.filter((s) => s.picture.layers.some((l) => l.kind === "photo" && !l.photoId)).length;
  return (
    <main className={styles.setup}>
      <section className={styles.setupForm}>
        <h1>Two names.<br />Your photos.</h1>
        <p className={styles.lead}>That&apos;s all we need. We&apos;ll lay out every page and you can change anything after.</p>
        <div className={styles.fields}>
          <label>Your name<input id="name-a" value={book.a} maxLength={40} autoComplete="off" placeholder="Maya" onChange={(e) => p.onChange({ a: e.target.value })} /></label>
          <label>Their name<input id="name-b" value={book.b} maxLength={40} autoComplete="off" placeholder="Jonah" onChange={(e) => p.onChange({ b: e.target.value })} /></label>
          <label><span>Together since <em>optional</em></span><input id="since" type="date" value={book.since} max={new Date().toISOString().slice(0, 10)} onChange={(e) => p.onChange({ since: e.target.value })} /></label>
        </div>
        <div className={styles.drop} data-over={over || undefined}
          onDragOver={(e) => { e.preventDefault(); setOver(true); }} onDragLeave={() => setOver(false)}
          onDrop={(e) => { e.preventDefault(); setOver(false); p.onFiles([...e.dataTransfer.files]); }}>
          <strong>{p.busy ? `Opening ${p.busy} ${p.busy === 1 ? "photo" : "photos"}…` : "Add your photos"}</strong>
          <span>{book.product === "coloring" ? `Between ${MIN_SPREADS} and ${MAX_SPREADS}. Clear faces work best.` : "Eight or more is lovely. Clear faces work best."}</span>
          <div><button type="button" className={styles.primary} onClick={() => input.current?.click()}>Choose photos</button><button type="button" className={styles.secondary} onClick={p.onApp}>From my Lovla app</button></div>
          <input ref={input} type="file" accept={ACCEPT} multiple hidden onChange={(e) => { p.onFiles([...(e.target.files ?? [])]); e.target.value = ""; }} />
        </div>
        {p.error && <p className={styles.warn} role="alert">{p.error}</p>}
        {n > 0 ? (
          <>
            <p className={styles.count}>{n} {n === 1 ? "photo" : "photos"}, in the order they were taken. Tap the one you want on the cover.</p>
            <ul className={styles.tiles}>
              {[...book.photos].sort((a, b) => (a.taken ?? "9").localeCompare(b.taken ?? "9")).map((ph) => (
                <li key={ph.id}>
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <button type="button" aria-pressed={p.favorite === ph.id} onClick={() => p.onFavorite(ph.id)} aria-label={`Use ${ph.name} on the cover`}><img src={photoSrc(ph)} alt="" /></button>
                  {p.favorite === ph.id && <span>Cover</span>}
                  <button type="button" className={styles.tileRemove} onClick={() => p.onRemove(ph.id)} aria-label={`Remove ${ph.name}`}>Remove</button>
                </li>
              ))}
            </ul>
          </>
        ) : (
          <button type="button" className={styles.link} onClick={p.onSamples}>No photos handy? Try it with ours</button>
        )}
      </section>
      <aside className={styles.setupBook}>
        <div ref={ref} className={`${styles.setupCover} ${styles.paperback}`}>{w > 0 && <PageCanvas book={book} page={book.cover} width={Math.min(w, 400)} label="Your cover" />}</div>
      </aside>
      <footer className={styles.actionBar}>
        <span>{n === 0 ? `${t.name}. Add photos to see your cover.` : need && book.product === "coloring" ? `Add ${need} more, or leave ${need === 1 ? "that page" : "those pages"} to fill later.` : `That makes ${size}.`}</span>
        <button type="button" className={styles.primary} disabled={!n || !!p.busy} onClick={p.onDone}>{p.laid ? "Back to my pages" : "Lay out my book"}</button>
      </footer>
    </main>
  );
}
