"use client";
import { useEffect, useRef, useState } from "react";
import type { Book, Photo } from "@/lib/shop/types";
import { REDOS, STYLES, type OrderView, type Proof } from "@/lib/shop/order";
import { asset } from "@/lib/shop/config";
import { money } from "@/lib/shop/pricing";
import FlipBook from "./FlipBook";
import Modal from "./Modal";
import { photoSrc } from "./Setup";
import styles from "./studio.module.css";

const at = (src: string) => (src.startsWith("/") ? asset(src) : src);
/** Big soft pixels that sharpen into the finished drawing. */
export function Pixels({ from, to, className, label }: { from?: string; to?: string; className?: string; label: string }) {
  const ref = useRef<HTMLCanvasElement>(null);
  useEffect(() => {
    const c = ref.current; if (!c) return;
    const x = c.getContext("2d")!, calm = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    let raf = 0, dead = false;
    const load = (s?: string) => new Promise<HTMLImageElement | undefined>((r) => { if (!s) return r(undefined); const i = new Image(); i.onload = () => r(i); i.onerror = () => r(undefined); i.src = at(s); });
    Promise.all([load(from), load(to)]).then(([a, b]) => {
      if (dead) return;
      const img = b ?? a; if (!img) return;
      const W = (c.width = 420), H = (c.height = 630), small = document.createElement("canvas"), sx = small.getContext("2d")!;
      const put = (i: HTMLImageElement, cells: number) => {
        const k = Math.max(W / i.naturalWidth, H / i.naturalHeight), w = W / k, h = H / k, ox = (i.naturalWidth - w) / 2, oy = (i.naturalHeight - h) * 0.38;
        if (cells >= W) return x.drawImage(i, ox, oy, w, h, 0, 0, W, H);
        small.width = Math.max(2, Math.round(cells)); small.height = Math.max(3, Math.round(cells * 1.5));
        sx.drawImage(i, ox, oy, w, h, 0, 0, small.width, small.height); x.imageSmoothingEnabled = false; x.drawImage(small, 0, 0, W, H); x.imageSmoothingEnabled = true;
      };
      if (calm) return void put(img, b ? W : 14);
      const t0 = performance.now();
      const step = (now: number) => {
        const t = (now - t0) / 1000;
        if (b) { put(b, 8 * 2 ** (Math.min(1, t / 1.1) * 6)); if (t < 1.1) raf = requestAnimationFrame(step); else put(b, W); }
        else if (a) { put(a, 12 + 5 * Math.sin(t * 1.7)); raf = requestAnimationFrame(step); }
      };
      raf = requestAnimationFrame(step);
    });
    return () => { dead = true; cancelAnimationFrame(raf); };
  }, [from, to]);
  return <canvas ref={ref} className={className} role="img" aria-label={label} />;
}
const STEPS = ["Drawing", "Your check", "Printing", "On its way"] as const;
const stepOf = (s: OrderView["status"]) => (s === "drawing" || s === "awaiting_payment" ? 0 : s === "review" ? 1 : s === "approved" || s === "printing" ? 2 : 3);

export type OrderActions = { approve: (key: string) => void; approveAll: () => void; redo: (key: string, style: string) => void; print: () => void };
export default function OrderPage({ order, act, busy, aside }: { order: OrderView; act: OrderActions; busy?: boolean; aside?: React.ReactNode }) {
  const [open, setOpen] = useState<string>(), [flip, setFlip] = useState(false), [compare, setCompare] = useState(false);
  const { book, proofs, status } = order, photo = (p: Proof): Photo | undefined => book.photos.find((x) => x.id === p.photoId);
  const ready = proofs.filter((p) => p.status === "ready" || p.status === "approved").length, approved = proofs.filter((p) => p.status === "approved").length;
  const offline = proofs.filter((p) => p.status === "offline").length, live = proofs.length - offline, now = proofs.find((p) => p.key === open);
  const done = live > 0 && approved === live, step = stepOf(status), checking = status === "review" || status === "drawing";
  const heading = status === "canceled" ? "This order was canceled" : status === "refunded" ? "This order was refunded" : step === 0 ? "We're drawing your pictures" : step === 1 ? "Your pictures are ready to check" : step === 2 ? "It's off to the printer" : status === "delivered" ? "It's arrived" : "It's on its way";
  return (
    <div className={styles.studio}><main className={styles.order}>
      <header className={styles.orderHead}>
        <div><h1>{heading}</h1><p>Order {order.number}. {order.copies === 1 ? "One copy" : `${order.copies} copies`}, {money(order.total)}. Updates go to {order.email}.</p></div>
        <ol className={styles.steps}>{STEPS.map((s, i) => <li key={s} data-state={i < step ? "done" : i === step ? "now" : undefined} aria-current={i === step ? "step" : undefined}>{s}</li>)}</ol>
      </header>
      {aside}
      {step >= 2 && status !== "canceled" && status !== "refunded" ? (
        <section className={styles.sent}>
          <div className={styles.sentBook}><FlipBook book={book} /></div>
          <div><h2>{step === 2 ? "Printing takes 3 to 5 business days" : "Keep an eye on the mailbox"}</h2><p>{step === 2 ? "We'll email you the tracking link the moment it leaves the printer." : "Here's where it is right now."}</p>{order.tracking.map((u) => <p key={u}><a href={u} className={styles.link}>Track the parcel</a></p>)}</div>
        </section>
      ) : proofs.length > 0 ? (
        <ul className={styles.proofs}>
          {proofs.map((p) => {
            const ph = photo(p);
            return (
              <li key={p.key} data-state={p.status}>
                <button type="button" onClick={() => { setOpen(p.key); setCompare(false); }} disabled={p.status === "waiting" || p.status === "drawing"} aria-label={`${p.label}, ${p.status}`}>
                  <Pixels from={ph && photoSrc(ph)} to={p.url} label={p.label} />
                </button>
                <div><span>{p.label}</span><em>{{ waiting: "Next up", drawing: "Drawing…", ready: "Check me", approved: "Approved", failed: "Needs another go", offline: "Draws after launch" }[p.status]}</em></div>
              </li>
            );
          })}
        </ul>
      ) : <div className={styles.orderFlip}><FlipBook book={book} /></div>}
      {checking && (
        <footer className={styles.actionBar}>
          <span>{live === 0 && offline ? "These photos get drawn once ordering is switched on." : proofs.length === 0 ? "Flip through it one last time." : step === 0 ? `${ready} of ${live} ready` : done ? "Everything's approved." : `${approved} of ${live} approved`}</span>
          <button type="button" className={styles.secondary} onClick={() => setFlip(true)}>Flip through</button>
          {step === 1 && !done && proofs.length > 0 && <button type="button" className={styles.secondary} onClick={act.approveAll}>Approve them all</button>}
          <button type="button" className={styles.primary} disabled={busy || step !== 1 || (proofs.length > 0 && !done)} onClick={act.print}>Print my {book.product === "magazine" ? "magazine" : "book"}</button>
        </footer>
      )}
      {now && (
        <Modal title={now.label} onClose={() => setOpen(undefined)} foot={now.status === "offline" ? <button type="button" className={styles.primary} onClick={() => setOpen(undefined)}>Got it</button> : <>
          <span className={styles.hint}>{now.tries >= REDOS ? "That was the last redo for this one." : `${REDOS - now.tries} ${REDOS - now.tries === 1 ? "redo" : "redos"} left`}</span>
          {now.tries < REDOS && STYLES.map((s) => <button key={s.key} type="button" className={s.key === "normal" ? styles.secondary : styles.quiet} onClick={() => { act.redo(now.key, s.key); setOpen(undefined); }}>{s.key === "normal" ? "Draw it again" : `Try ${s.label.toLowerCase()}`}</button>)}
          <button type="button" className={styles.primary} disabled={now.status === "failed"} onClick={() => { act.approve(now.key); const i = proofs.findIndex((p) => p.key === now.key), nx = [...proofs.slice(i + 1), ...proofs.slice(0, i)].find((p) => p.status === "ready"); setOpen(nx?.key); setCompare(false); }}>Looks good</button></>}>
          {now.status === "offline" ? <p>This is one of your own photos. The preview has no connection to Lovla&apos;s drawing service, so it can&apos;t turn it into a coloring page yet. On the live site it&apos;s drawn by the same model as the app.</p> : (
            <div className={styles.compare}>
              <Pixels key={now.key} to={compare ? photo(now) && photoSrc(photo(now)!) : now.url} label={now.label} />
              <button type="button" className={styles.quiet} aria-pressed={compare} onClick={() => setCompare(!compare)}>{compare ? "Show the drawing" : "Show the photo"}</button>
            </div>)}
        </Modal>
      )}
      {flip && <Modal wide title="Your book" onClose={() => setFlip(false)}><div className={styles.modalFlip}><FlipBook book={book} hint /></div></Modal>}
    </main></div>
  );
}
export function proofsFor(book: Book, frames: { page: { id: string }; layer: { id: string; photoId?: string } }[]): Proof[] {
  return frames.map((f, i) => {
    const spread = book.spreads.findIndex((s) => s.picture.id === f.page.id);
    return { key: `${f.page.id}.${f.layer.id}`, pageId: f.page.id, layerId: f.layer.id, photoId: f.layer.photoId ?? "", label: spread < 0 ? "Cover" : `Picture ${spread + 1}`, status: "waiting", tries: 0, i } as Proof;
  });
}
