"use client";
import { useCallback, useEffect, useMemo, useReducer, useRef, useState, type ReactNode } from "react";
import { newBook, patchPage, pour, problems as find } from "@/lib/shop/book";
import { templateFor } from "@/lib/shop/templates";
import { clearDraft, loadBook, photosFromFirstStudio, readPhoto, saveBlob, saveBook } from "@/lib/shop/photos";
import { asset, isPreview } from "@/lib/shop/config";
import { money, quote } from "@/lib/shop/pricing";
import { startOrder } from "@/lib/shop/client";
import type { Book, Photo } from "@/lib/shop/types";
import Gallery, { sampleBook } from "./Gallery";
import Setup from "./Setup";
import Editor from "./Editor";
import Checkout, { type Details } from "./Checkout";
import FlipBook from "./FlipBook";
import Modal from "./Modal";
import SignIn, { type SignedIn } from "./SignIn";
import styles from "./studio.module.css";

type Step = "style" | "photos" | "pages" | "order";
type State = { book?: Book; past: Book[]; future: Book[]; key?: string; at: number };
type Action = { do: "set"; book?: Book } | { do: "change"; fn: (b: Book) => Book; key?: string; now: number } | { do: "undo" } | { do: "redo" };
function reduce(s: State, a: Action): State {
  if (a.do === "set") return { book: a.book, past: [], future: [], at: 0 };
  if (!s.book) return s;
  if (a.do === "undo") return s.past.length ? { book: s.past[s.past.length - 1], past: s.past.slice(0, -1), future: [s.book, ...s.future], at: 0 } : s;
  if (a.do === "redo") return s.future.length ? { book: s.future[0], past: [...s.past, s.book], future: s.future.slice(1), at: 0 } : s;
  const book = a.fn(s.book);
  // A drag or a burst of typing counts as one step back.
  const same = a.key && a.key === s.key && a.now - s.at < 1500;
  return { book, past: same ? s.past : [...s.past.slice(-60), s.book], future: [], key: a.key, at: a.now };
}
const STEPS: [Step, string][] = [["photos", "Photos"], ["pages", "Pages"], ["order", "Order"]];

export default function Studio({ onPreviewPay, foot }: { onPreviewPay?: (book: Book, d: Details) => void; foot?: ReactNode }) {
  const [state, send] = useReducer(reduce, { past: [], future: [], at: 0 });
  const { book } = state;
  const [step, setStep] = useState<Step>("style");
  const [spread, setSpread] = useState(-1);
  const [favorite, setFavorite] = useState<string>();
  const [laid, setLaid] = useState(false);
  const [busy, setBusy] = useState(0);
  const [error, setError] = useState<string>();
  const [flip, setFlip] = useState<number>();
  const [signIn, setSignIn] = useState(false);
  const [account, setAccount] = useState<SignedIn | null>(null);
  const [paying, setPaying] = useState<string>();
  const [saved, setSaved] = useState(true);
  const carried = useRef<File[]>([]);
  const change = useCallback((fn: (b: Book) => Book, key?: string) => send({ do: "change", fn, key, now: performance.now() }), []);

  useEffect(() => {
    let gone = false;
    loadBook().then(async (b) => {
      if (gone) return;
      if (b) { send({ do: "set", book: b }); setLaid(b.photos.length > 0); setFavorite(b.cover.layers.find((l) => l.kind === "photo")?.photoId); }
      else carried.current = await photosFromFirstStudio();
    }).catch(() => undefined);
    return () => { gone = true; };
  }, []);
  useEffect(() => {
    if (!book) return;
    const t = setTimeout(() => saveBook(book).then(() => setSaved(true), () => setSaved(false)), 500);
    return () => clearTimeout(t);
  }, [book]);
  useEffect(() => {
    const k = (e: KeyboardEvent) => {
      if (!(e.metaKey || e.ctrlKey) || e.key.toLowerCase() !== "z" || /INPUT|TEXTAREA/.test((e.target as HTMLElement).tagName)) return;
      e.preventDefault(); send({ do: e.shiftKey ? "redo" : "undo" });
    };
    window.addEventListener("keydown", k); return () => window.removeEventListener("keydown", k);
  }, []);
  const go = (s: Step) => { setStep(s); setError(undefined); window.scrollTo({ top: 0 }); };

  /** Before pages are laid out, new photos re-pour the book. After, they join the tray and fill the gaps. */
  const place = useCallback((b: Book, photos: Photo[], fav?: string): Book => {
    if (!laid) return pour({ ...b, photos: [] }, photos, fav);
    const fresh = photos.filter((p) => !b.photos.some((q) => q.id === p.id));
    let next: Book = { ...b, photos };
    for (const s of next.spreads) for (const l of s.picture.layers) {
      if (l.kind !== "photo" || l.photoId || !fresh.length) continue;
      const id = fresh.shift()!.id;
      next = patchPage(next, s.picture.id, (p) => ({ ...p, layers: p.layers.map((x) => (x.id === l.id ? { ...x, photoId: id } : x)) }));
      next = patchPage(next, s.words.id, (p) => ({ ...p, layers: p.layers.map((x) => (x.kind === "photo" ? { ...x, photoId: id } : x)) }));
    }
    if (b.product === "coloring" && fresh.length) {
      const more = pour(newBook(b.template, b, b.spreads.length + fresh.length), fresh);
      const start = b.spreads.length;
      const tail = newBook(b.template, b, start + fresh.length).spreads.slice(start).map((s, i) => {
        const id = fresh[i]?.id;
        const put = (p: typeof s.words) => ({ ...p, layers: p.layers.map((l) => (l.kind === "photo" ? { ...l, photoId: id } : l)) });
        return { ...s, words: put(s.words), picture: put(s.picture) };
      });
      next = { ...next, spreads: [...next.spreads, ...tail].slice(0, Math.max(30, more.spreads.length)) };
    }
    return next;
  }, [laid]);
  const addFiles = useCallback(async (files: File[]) => {
    if (!files.length) return;
    setError(undefined); setBusy(files.length);
    const good: Photo[] = [], bad: string[] = [];
    for (const f of files.slice(0, 60)) {
      try { const r = await readPhoto(f); await saveBlob(r.photo.id, r.blob).catch(() => setSaved(false)); good.push(r.photo); } catch (e) { bad.push((e as Error).message); }
      setBusy((n) => Math.max(0, n - 1));
    }
    setBusy(0);
    if (good.length) change((b) => place(b, [...b.photos.filter((p) => !p.sample), ...good], undefined));
    if (bad.length) setError(bad.slice(0, 2).join(" "));
  }, [change, place]);
  const pick = (key: string, theme: number) => {
    const old = book, next = newBook(key, { a: old?.a, b: old?.b, since: old?.since, theme });
    const photos = old?.photos.filter((p) => !p.sample) ?? [];
    send({ do: "set", book: photos.length ? pour(next, photos, favorite) : next });
    setLaid(false); go("photos");
    if (!photos.length && carried.current.length) { const f = carried.current; carried.current = []; setTimeout(() => void addFiles(f), 0); }
  };
  const issues = useMemo(() => (book ? find(book) : []), [book]);
  const pay = async (d: Details) => {
    if (!book) return;
    if (onPreviewPay) return onPreviewPay(book, d);
    try { setError(undefined); window.location.href = await startOrder(book, d, account?.token, setPaying); } catch (e) { setError((e as Error).message); setPaying(undefined); }
  };
  const can = (s: Step) => s === "style" || (!!book && (s === "photos" || laid));

  return (
    <div className={styles.studio} data-step={step}>
      <header className={styles.top}>
        <a className={styles.brand} href={isPreview() ? "#top" : "/"} aria-label="Lovla home">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src={asset("/press-kit/brand/lovla-wordmark-plum.svg")} alt="Lovla" width={78} height={28} />
        </a>
        {step === "style" ? <nav aria-label="On this page" className={styles.pageNav}><a href="#styles">Styles</a><a href="#inside">Inside</a><a href="#questions">Questions</a></nav> : <nav aria-label="Steps"><button type="button" className={styles.backTo} onClick={() => go("style")}>Styles</button>{STEPS.map(([s, label]) => <button key={s} type="button" disabled={!can(s)} aria-current={step === s ? "step" : undefined} onClick={() => go(s)}>{label}</button>)}</nav>}
        <div className={styles.topEnd}>
          {step === "style" && <a className={styles.primary} href="#styles">Make yours</a>}
          {step === "pages" && book && <>
            <button type="button" className={styles.quiet} disabled={!state.past.length} onClick={() => send({ do: "undo" })}>Undo</button>
            <button type="button" className={styles.quiet} disabled={!state.future.length} onClick={() => send({ do: "redo" })}>Redo</button>
            <button type="button" className={styles.secondary} onClick={() => setFlip(spread < 0 ? 0 : spread + 2)}>Flip through</button>
            <button type="button" className={styles.primary} onClick={() => go("order")}>Order, {money(quote(book).book)}</button>
          </>}
        </div>
      </header>
      {!saved && book && <p className={styles.notice}>This browser isn&apos;t letting us save your draft. Finish in one sitting, or try another browser.</p>}
      {step === "style" && <Gallery onPick={pick} resume={laid && book ? templateFor(book.template).name : undefined} onResume={() => go("pages")} foot={foot} />}
      {step === "photos" && book && (
        <Setup book={book} favorite={favorite} busy={busy} error={error} laid={laid}
          onChange={(patch) => change((b) => ({ ...b, ...patch }), "names")} onFiles={(f) => void addFiles(f)}
          onRemove={(id) => { if (favorite === id) setFavorite(undefined); change((b) => { const photos = b.photos.filter((p) => p.id !== id); if (!laid) return photos.length ? pour({ ...b, photos: [] }, photos) : newBook(b.template, b); const strip = (p: Book["cover"]) => ({ ...p, layers: p.layers.map((l) => (l.kind === "photo" && l.photoId === id ? { ...l, photoId: undefined } : l)) }); return { ...b, photos, cover: strip(b.cover), first: strip(b.first), last: strip(b.last), spreads: b.spreads.map((s) => ({ ...s, words: strip(s.words), picture: strip(s.picture) })) }; }); }}
          onFavorite={(id) => { setFavorite(id); change((b) => { let first = true; return { ...b, cover: { ...b.cover, layers: b.cover.layers.map((l) => { if (l.kind !== "photo" || !first) return l; first = false; return { ...l, photoId: id, cx: 0.5 }; }) } }; }); }}
          onSamples={() => change((b) => ({ ...sampleBook(templateFor(b.template), b.theme), a: b.a || "Maya", b: b.b || "Jonah", since: b.since }))}
          onApp={() => setSignIn(true)} onDone={() => { setLaid(true); setSpread(laid ? spread : 0); go("pages"); }} />
      )}
      {step === "pages" && book && <Editor book={book} at={Math.min(spread, book.spreads.length)} onAt={setSpread} onChange={change} onMore={() => go("photos")} problems={issues} />}
      {step === "order" && book && <Checkout book={book} account={account} onSignIn={() => setSignIn(true)} onFix={(s) => { if (s === undefined && (!book.a.trim() || !book.b.trim())) return go("photos"); setSpread(s ?? -1); go("pages"); }} onPay={(d) => void pay(d)} busy={paying} error={error} />}
      {flip !== undefined && book && (
        <Modal wide title="Flip through" onClose={() => setFlip(undefined)} foot={<><span className={styles.hint}>Drag a page, or use the arrow keys.</span><button type="button" className={styles.primary} onClick={() => { setFlip(undefined); go("order"); }}>Order this book</button></>}>
          <div className={styles.modalFlip}><FlipBook book={book} start={flip} hint={!flip} onEdit={(s) => { setSpread(s); setFlip(undefined); }} /></div>
        </Modal>
      )}
      {signIn && <SignIn account={account} onClose={() => setSignIn(false)} onIn={setAccount} onPhotos={(files) => { setSignIn(false); void addFiles(files); }} />}
      {step === "pages" && <button type="button" className={styles.startOver} onClick={() => { void clearDraft(); send({ do: "set" }); setLaid(false); setFavorite(undefined); go("style"); }}>Start a new book</button>}
    </div>
  );
}
