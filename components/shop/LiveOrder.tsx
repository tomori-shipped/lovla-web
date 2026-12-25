"use client";
import { useCallback, useEffect, useState } from "react";
import { call } from "@/lib/shop/config";
import { clearDraft } from "@/lib/shop/photos";
import { money } from "@/lib/shop/pricing";
import type { OrderView } from "@/lib/shop/order";
import FlipBook from "./FlipBook";
import OrderPage from "./OrderPage";
import styles from "./studio.module.css";
export default function LiveOrder({ token }: { token: string }) {
  const [order, setOrder] = useState<OrderView>(), [error, setError] = useState<string>(), [busy, setBusy] = useState(false);
  const read = useCallback(async (body?: object) => {
    const n = await call<OrderView>(`/orders/${token}`, body);
    // Keep the pictures already on screen: a new signed link each time would reload every one of them.
    setOrder((was) => (!was ? n : { ...n, book: was.book, proofs: n.proofs.map((p) => { const w = was.proofs.find((x) => x.key === p.key); return w?.url && w.status !== "drawing" && p.url && w.tries === p.tries ? { ...p, url: w.url } : p; }) }));
  }, [token]);
  const status = order?.status, waiting = !status || status === "drawing" || status === "awaiting_payment";
  useEffect(() => {
    let stop = false;
    const go = () => read().catch((e: Error) => !stop && setError(e.message));
    void Promise.resolve().then(go);
    const t = setInterval(go, waiting ? 5000 : 60000);
    return () => { stop = true; clearInterval(t); };
  }, [read, waiting]);
  // The book is bought, so the next visit to the shop starts fresh.
  useEffect(() => { if (status && status !== "awaiting_payment" && window.location.search.includes("paid")) { void clearDraft(); window.history.replaceState(null, "", window.location.pathname); } }, [status]);
  const act = async (body: object) => { setBusy(true); setError(undefined); try { await read(body); } catch (e) { setError((e as Error).message); } setBusy(false); };
  const pay = async () => { setBusy(true); setError(undefined); try { window.location.href = (await call<{ url: string }>(`/orders/${token}/pay`, {})).url; } catch (e) { setError((e as Error).message); setBusy(false); } };
  if (!order) return <div className={styles.studio}><main className={styles.lone}><h1>{error ?? "Finding your order…"}</h1></main></div>;
  if (order.status === "awaiting_payment") return (
    <div className={styles.studio}><main className={styles.order}>
      <header className={styles.orderHead}><div><h1>Your book is saved.</h1><p>Finish paying and we&apos;ll start drawing. {money(order.total)} before tax.</p></div></header>
      {error && <p className={styles.warn} role="alert">{error}</p>}
      <div className={styles.orderFlip}><FlipBook book={order.book} hint /></div>
      <footer className={styles.actionBar}><a className={styles.textButton} href="/shop">Change something first</a><button type="button" className={styles.primary} disabled={busy} onClick={() => void pay()}>{busy ? "Opening payment…" : "Continue to payment"}</button></footer>
    </main></div>
  );
  return <OrderPage order={order} busy={busy} aside={error ? <p className={styles.warn} role="alert">{error}</p> : undefined} act={{ approve: (key) => void act({ action: "approve", key }), approveAll: () => void act({ action: "approveAll" }), redo: (key, style) => void act({ action: "redo", key, style }), print: () => void act({ action: "print" }) }} />;
}
