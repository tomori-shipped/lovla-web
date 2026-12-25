"use client";
import { useEffect, useMemo, useRef, useState, type ReactNode } from "react";
import { TEMPLATES } from "@/lib/shop/templates";
import { newBook, pour } from "@/lib/shop/book";
import { arrives, from, money, SHIPPING, SIZES } from "@/lib/shop/pricing";
import { SAMPLES } from "@/lib/shop/samples";
import { asset } from "@/lib/shop/config";
import type { Template } from "@/lib/shop/templates";
import FlipBook from "./FlipBook";
import PageCanvas from "./PageCanvas";
import Modal from "./Modal";
import styles from "./studio.module.css";

const COUPLES: [string, string, string][] = [["Maya", "Jonah", "2023-06-17"], ["Lena", "Theo", "2022-02-04"], ["Ivy", "Marcus", "2024-09-21"], ["Priya", "Sam", "2021-11-12"]];
export function sampleBook(t: Template, themeIndex = 0) {
  const i = TEMPLATES.indexOf(t), [a, b, since] = COUPLES[i % COUPLES.length];
  const photos = [...SAMPLES.slice(i % 5), ...SAMPLES.slice(0, i % 5)];
  const book = pour(newBook(t.key, { a, b, since, theme: themeIndex }), photos, photos[0].id);
  if (t.product === "magazine") return book;
  // Five sample photos, shown three times, make a book long enough to flip through.
  const full = newBook(t.key, { a, b, since, theme: themeIndex }, 15);
  return { ...book, spreads: full.spreads.map((s, k) => {
    const id = (j: number) => photos[(k + j) % photos.length].id;
    let j = 0;
    return { ...s, words: { ...s.words, layers: s.words.layers.map((l) => (l.kind === "photo" ? { ...l, photoId: id(0) } : l)) }, picture: { ...s.picture, layers: s.picture.layers.map((l) => (l.kind === "photo" ? { ...l, photoId: id(j++) } : l)) } };
  }) };
}
export function useWidth<T extends HTMLElement>() {
  const ref = useRef<T>(null);
  const [w, setW] = useState(0);
  useEffect(() => {
    if (!ref.current) return;
    const ro = new ResizeObserver(([e]) => setW(e.contentRect.width));
    ro.observe(ref.current);
    return () => ro.disconnect();
  }, []);
  return [ref, w] as const;
}
function Shot({ name, alt, w, h, eager }: { name: string; alt: string; w: number; h: number; eager?: boolean }) {
  // eslint-disable-next-line @next/next/no-img-element
  return <img src={asset(`/shop/photos/${name}.webp`)} alt={alt} width={w} height={h} loading={eager ? "eager" : "lazy"} fetchPriority={eager ? "high" : undefined} decoding="async" />;
}
function Tile({ t, onOpen }: { t: Template; onOpen: () => void }) {
  const [ref, w] = useWidth<HTMLButtonElement>();
  const book = useMemo(() => sampleBook(t), [t]);
  return (
    <article className={styles.tile}>
      <button ref={ref} type="button" className={styles.tileStage} onClick={onOpen} aria-label={`Look inside ${t.name}`}>
        {w > 0 && <span className={styles.paperback}><PageCanvas book={book} page={book.cover} width={Math.round(w * 0.6)} label={`${t.name} cover`} /></span>}
      </button>
      <h3>{t.name}</h3>
      <p>{t.line}</p>
    </article>
  );
}
/** The same picture as a photo and as the coloring page it became. */
function Compare() {
  const [at, setAt] = useState(46), p = SAMPLES[1];
  return (
    <div className={styles.compareShot} style={{ "--at": `${at}%` } as React.CSSProperties}>
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img src={asset(p.line!)} alt="The coloring page Lovla drew from it" width={1122} height={1402} loading="lazy" />
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img src={asset(p.src)} alt="A photo of a couple laughing in a pumpkin field" width={1122} height={1402} loading="lazy" />
      <i aria-hidden="true" />
      <input type="range" min={0} max={100} value={at} aria-label="Slide between the photo and the coloring page" onChange={(e) => setAt(Number(e.target.value))} />
    </div>
  );
}
const KINDS = [["all", "All"], ["coloring", "Coloring books"], ["magazine", "Magazines"]] as const;
const ASKED: [string, string][] = [
  ["Which photos work best?", "Clear faces and good light. Selfies, holidays, the blurry one you both love. You'll need at least eight for a coloring book, and up to thirty."],
  ["Can I see it before it prints?", "Yes. Once you've paid, we draw your pictures and email you to check them. If one isn't right we'll draw it again for free, up to twice. Nothing prints until you approve it."],
  ["What paper is it on?", "Uncoated 60 lb paper, which takes pencil and crayon beautifully. Markers can show through, so your words go on the back of each picture instead of another drawing."],
  ["We live apart. Can we each get one?", "That's what it's for. Order two and we'll send one to each address. Shipping is free on two or more."],
  ["Do I need the Lovla app?", "No. Order as a guest. If you do use the app, sign in and pick photos you've already colored together."],
  ["Where do you ship?", "Anywhere in the United States for now."],
];

export default function Gallery({ onPick, resume, onResume, foot }: { onPick: (key: string, theme: number) => void; resume?: string; onResume: () => void; foot?: ReactNode }) {
  const [kind, setKind] = useState<(typeof KINDS)[number][0]>("all");
  const [open, setOpen] = useState<Template | null>(null);
  const [tint, setTint] = useState(0);
  const [when, setWhen] = useState("");
  // Dates depend on today, so they're filled in on the visitor's side.
  useEffect(() => { const t = setTimeout(() => setWhen(arrives())); return () => clearTimeout(t); }, []);
  const demo = useMemo(() => sampleBook(TEMPLATES[1]), []);
  const inside = useMemo(() => (open ? sampleBook(open, tint) : null), [open, tint]);
  const list = TEMPLATES.filter((t) => kind === "all" || t.product === kind);
  return (
    <main className={styles.shop}>
      <section className={styles.hero}>
        <h1>Color your <em>love story.</em></h1>
        <p>Your photos, drawn as coloring pages<br /> and printed as a book for two.</p>
        <div className={styles.heroDo}>
          <a className={styles.primary} href="#styles">Make yours</a>
          {resume ? <button type="button" className={styles.textButton} onClick={onResume}>Finish {resume}</button> : <a className={styles.textButton} href="#inside">Look inside</a>}
        </div>
        <small>From {money(from("coloring"))}. Order two and shipping is free.</small>
        <div className={styles.heroShot}><Shot eager name="open" w={2000} h={1125} alt="An open Lovla coloring book. Words and a photo on the left, and the same photo as a half colored-in drawing on the right, with three pencils beside it." /></div>
      </section>

      <section className={styles.split}>
        <div>
          <h2>Photo in.<br />Coloring page out.</h2>
          <p>We draw every picture from your real photo, so it looks like the two of you. Down to the plaid shirt.</p>
          <p className={styles.quietLine}>Drag to see one happen.</p>
        </div>
        <Compare />
      </section>

      <section className={styles.styles} id="styles">
        <header>
          <h2>Pick a style.<br /><span>We lay out the rest.</span></h2>
          <div className={styles.segment} role="group" aria-label="Show">{KINDS.map(([k, label]) => <button key={k} type="button" aria-pressed={kind === k} onClick={() => setKind(k)}>{label}</button>)}</div>
        </header>
        <div className={styles.grid}>{list.map((t) => <Tile key={t.key} t={t} onOpen={() => { setTint(0); setOpen(t); }} />)}</div>
      </section>

      <section className={styles.inside} id="inside">
        <h2>Your words on the left.<br />The two of you on the right.</h2>
        <p>Go on, turn a page.</p>
        <div className={styles.insideBook}><FlipBook book={demo} hint start={2} /></div>
      </section>

      <section className={styles.facts}>
        <article className={styles.factWide}>
          <div><h3>Paper that likes pencils.</h3><p>Uncoated and bright white, so color goes down soft and even. Every page is a full 8.5 × 11 inches.</p></div>
          <Shot name="macro" w={1800} h={1080} alt="An orange pencil coloring in a pumpkin on the page" />
        </article>
        <article>
          <div><h3>One for you.<br />One for them.</h3><p>Two copies, two addresses, free shipping. Color the same page on the same night.</p></div>
          <Shot name="pair" w={1800} h={1080} alt="Two Lovla paperbacks, Miles between us and The story of Maya and Jonah" />
        </article>
        <article className={styles.factPlain}>
          <h3>You approve<br />every page.</h3>
          <p>We email you the drawings before anything prints. Not right? We&apos;ll draw it again, free.</p>
        </article>
      </section>

      <section className={styles.prices}>
        <h2>Priced by the picture count.</h2>
        <div className={styles.priceRow}>
          {SIZES.coloring.map((s) => <div key={s.upTo}><strong>{money(s.price)}</strong><span>Up to {s.upTo} pictures</span><small>{money(s.extra)} for each extra copy</small></div>)}
          <div><strong>{money(from("magazine"))}</strong><span>Magazines, from 20 pages</span><small>{money(SIZES.magazine[0].extra)} for each extra copy</small></div>
        </div>
        <p>US shipping is {money(SHIPPING)}, and free when you order two or more.{when && ` Order today and it should arrive ${when}.`} Sales tax is added at checkout where it applies.</p>
      </section>

      <section className={styles.asked} id="questions">
        <h2>Good questions.</h2>
        <div>{ASKED.map(([q, a]) => <details key={q}><summary>{q}</summary><p>{a}</p></details>)}</div>
      </section>

      <section className={styles.last}>
        <h2>You already have the photos.</h2>
        <a className={styles.primary} href="#styles">Make yours</a>
      </section>
      {foot}

      {open && inside && (
        <Modal title={open.name} wide onClose={() => setOpen(null)}
          foot={<>
            <div className={styles.themes} role="group" aria-label="Colors">{open.themes.map((t, i) => <button key={t.name} type="button" aria-pressed={tint === i} aria-label={t.name} title={t.name} onClick={() => setTint(i)}><i style={{ background: `linear-gradient(135deg, ${t.accent} 50%, ${t.pop} 50%)` }} /></button>)}<span>{open.themes[tint].name}</span></div>
            <span className={styles.footPrice}>{open.product === "magazine" ? "Magazine" : "Coloring book"}, from {money(from(open.product))}</span>
            <button type="button" className={styles.primary} onClick={() => onPick(open.key, tint)}>Use this style</button>
          </>}>
          <p className={styles.modalLine}>{open.line}</p>
          <div className={styles.modalFlip}><FlipBook key={open.key + tint} book={inside} hint /></div>
        </Modal>
      )}
    </main>
  );
}
