"use client";
import { useState } from "react";
import { money } from "@/lib/shop/pricing";
import type { Address } from "@/lib/shop/order";
import styles from "./studio.module.css";
export type DeskOrder = {
  number: string; placed: string; customer: string; email: string; title: string; product: "coloring" | "magazine"; copies: number; state: string; status: string; note?: string | null;
  total: number; tax?: number; costs: { label: string; cents: number }[]; files: { label: string; href?: string }[]; addresses: Address[]; tracking?: string[];
};
export type DeskDo = { number: string; do: "send" | "ordered" | "shipped" | "files"; cost?: string; tracking?: string };
const HOW = {
  coloring: ["Print Book, US Letter (8.5 × 11)", "Perfect Bound", "Standard Color", "60# Uncoated, White", "Matte cover"],
  magazine: ["Magazine, US Letter (8.5 × 11)", "Saddle Stitch", "Premium Color", "80# Coated, White", "Matte cover"],
};
function Address_({ a }: { a: Address }) {
  const lines = [a.name, a.line1, a.line2, `${a.city}, ${a.state} ${a.zip}`, a.phone].filter(Boolean);
  const [done, setDone] = useState(false);
  return <div className={styles.addressCard}><p>{lines.map((l) => <span key={l}>{l}</span>)}</p><button type="button" className={styles.link} onClick={() => void navigator.clipboard.writeText(lines.join("\n")).then(() => setDone(true))}>{done ? "Copied" : "Copy"}</button></div>;
}
function Card({ o, auto, onDo }: { o: DeskOrder; auto: boolean; onDo: (d: DeskDo) => void }) {
  const [cost, setCost] = useState(""), [track, setTrack] = useState("");
  const spent = o.costs.reduce((a, c) => a + c.cents, 0), printed = o.costs.some((c) => c.label.startsWith("Print")), ready = o.state === "approved" && o.files.length > 0;
  return (
    <li data-waiting={o.state === "approved" || undefined}>
      <div className={styles.deskWho}><strong>{o.title}</strong><span>{o.number}, {o.placed.includes("T") ? new Date(o.placed).toLocaleDateString("en-US", { month: "short", day: "numeric" }) : o.placed}. {o.copies === 1 ? "1 copy" : `${o.copies} copies`} for {o.customer}, <a href={`mailto:${o.email}`}>{o.email}</a></span><em>{o.status}</em>{o.note && <span>They said: {o.note}</span>}</div>
      <table><tbody><tr><th scope="row">Customer paid</th><td>{money(o.total)}</td></tr>{o.costs.map((c) => <tr key={c.label}><th scope="row">{c.label}</th><td>−{money(c.cents)}</td></tr>)}<tr><th scope="row">{printed ? "You keep" : "Left, before printing"}</th><td>{money(o.total - spent)}</td></tr></tbody></table>
      {(ready || o.state === "printing") && (
        <div className={styles.deskDo}>
          {ready && <>
            <div className={styles.deskFiles}>{o.files.map((f) => (f.href ? <a key={f.label} className={styles.secondary} href={f.href} download>{f.label} PDF</a> : <span key={f.label} className={styles.hint}>{f.label}</span>))}</div>
            {auto ? <button type="button" className={styles.primary} onClick={() => onDo({ number: o.number, do: "send" })}>Send to the printer</button> : <>
              <ol className={styles.how}>
                <li>On <a href="https://www.lulu.com/create" target="_blank" rel="noreferrer">lulu.com</a>, start a {HOW[o.product][0]}. Choose {HOW[o.product].slice(1).join(", ")}.</li>
                <li>Upload the two PDFs above.</li>
                <li>Order {o.copies === 1 ? "1 copy" : `${o.copies} copies`} by Mail to {o.addresses.length > 1 ? "these two addresses, one each" : "this address"}.</li>
              </ol>
              {o.addresses.map((a, i) => <Address_ key={i} a={a} />)}
              <form onSubmit={(e) => { e.preventDefault(); onDo({ number: o.number, do: "ordered", cost }); }}><label>What Lulu charged you<input inputMode="decimal" placeholder="10.21" value={cost} onChange={(e) => setCost(e.target.value)} /></label><button type="submit" className={styles.primary}>I&apos;ve ordered it</button></form>
            </>}
          </>}
          {o.state === "printing" && !auto && <form onSubmit={(e) => { e.preventDefault(); onDo({ number: o.number, do: "shipped", tracking: track }); }}><label>Tracking link from Lulu<input type="url" placeholder="https://" value={track} onChange={(e) => setTrack(e.target.value)} /></label><button type="submit" className={styles.primary}>It&apos;s shipped</button></form>}
        </div>
      )}
    </li>
  );
}
/** What the owner sees: every order, what it earned, and what to do next. */
export default function Desk({ orders, auto = false, note, onDo }: { orders: DeskOrder[]; auto?: boolean; note?: string; onDo: (d: DeskDo) => void }) {
  const sum = (f: (o: DeskOrder) => number) => orders.reduce((a, o) => a + f(o), 0), cost = (o: DeskOrder) => o.costs.reduce((a, c) => a + c.cents, 0), todo = orders.filter((o) => o.state === "approved").length;
  return (
    <div className={styles.studio}><main className={styles.desk}>
      <header><h1>{todo ? `${todo} to print` : "Orders"}</h1>{note && <p role="status">{note}</p>}</header>
      <dl className={styles.deskSum}><div><dt>Orders</dt><dd>{orders.length}</dd></div><div><dt>Taken</dt><dd>{money(sum((o) => o.total))}</dd></div><div><dt>Costs so far</dt><dd>{money(sum(cost))}</dd></div><div><dt>Yours to keep</dt><dd>{money(sum((o) => o.total - cost(o)))}</dd></div></dl>
      <ul>{orders.map((o) => <Card key={o.number} o={o} auto={auto} onDo={onDo} />)}</ul>
    </main></div>
  );
}
