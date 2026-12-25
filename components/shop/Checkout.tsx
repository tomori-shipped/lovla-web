"use client";
import { useEffect, useState } from "react";
import { arrives, FREE_FROM, money, quote, SHIPPING } from "@/lib/shop/pricing";
import { conversions, pageCount, problems, repeats } from "@/lib/shop/book";
import { templateFor } from "@/lib/shop/templates";
import { isPreview } from "@/lib/shop/config";
import type { Book } from "@/lib/shop/types";
import type { Address } from "@/lib/shop/order";
import FlipBook from "./FlipBook";
import styles from "./studio.module.css";

export type Details = { copies: number; homes: 1 | 2; email: string; second?: Address; note: string };
const BLANK: Address = { name: "", line1: "", line2: "", city: "", state: "", zip: "", phone: "" };
export type Account = { email: string } | null;

export default function Checkout({ book, account, onSignIn, onFix, onPay, busy, error }: { book: Book; account: Account; onSignIn: () => void; onFix: (spread?: number) => void; onPay: (d: Details) => void; busy?: string; error?: string }) {
  const [plan, setPlan] = useState<"one" | "each" | "two">("one");
  const [email, setEmail] = useState("");
  const [second, setSecond] = useState<Address>(BLANK);
  const [note, setNote] = useState("");
  const [tried, setTried] = useState(false);
  const [when, setWhen] = useState("");
  useEffect(() => { const t = setTimeout(() => setWhen(arrives())); return () => clearTimeout(t); }, []);
  const copies = plan === "one" ? 1 : 2, homes = plan === "each" ? 2 : 1;
  const q = quote(book, copies, homes), all = problems(book), stop = all.filter((p) => p.stops), t = templateFor(book.template);
  const one = quote(book), pair = quote(book, 2);
  const mail = account?.email ?? email.trim(), mailOk = /^\S+@\S+\.\S+$/.test(mail);
  const secondOk = homes === 1 || (["name", "line1", "city", "state", "zip", "phone"] as const).every((k) => second[k].trim());
  const coloring = book.product === "coloring", drawn = conversions(book), twice = repeats(book), thing = coloring ? "book" : "magazine";
  const them = book.b.trim() || "them";
  const field = (k: keyof Address, label: string, auto: string, wide?: boolean) => (
    <label data-wide={wide || undefined}>{label}<input id={`to-${k}`} value={second[k]} autoComplete={`section-second shipping ${auto}`} aria-invalid={(tried && k !== "line2" && !second[k].trim()) || undefined} onChange={(e) => setSecond({ ...second, [k]: e.target.value })} /></label>
  );
  const plans = [["one", `One ${thing}`, "To one address", one], ["each", "One for each of you", "Two copies, two addresses", pair], ["two", "Two, side by side", "Two copies, one address", pair]] as const;
  return (
    <main className={styles.checkout}>
      <section className={styles.checkBook}><FlipBook book={book} hint /></section>
      <section className={styles.checkForm}>
        <h1>{t.name}</h1>
        <p className={styles.lead}>For {book.a.trim() || "you"} and {them}. {coloring ? `${book.spreads.length} pictures to color, ${pageCount(book)} pages, uncoated paper, matte cover.` : `${pageCount(book)} pages in full color on smooth coated paper.`}{twice > 0 && ` ${twice} ${twice === 1 ? "picture is" : "pictures are"} printed twice, so you each get one.`}</p>
        {stop.length > 0 && (
          <div className={styles.fixes} role="alert"><strong>Before you order</strong><ul>{stop.slice(0, 4).map((p, i) => <li key={i}><button type="button" className={styles.link} onClick={() => onFix(p.spread)}>{p.text}</button></li>)}{stop.length > 4 && <li>and {stop.length - 4} more</li>}</ul></div>
        )}
        {all.filter((p) => !p.stops).map((p, i) => <p key={i} className={styles.warn}>{p.text}</p>)}
        <fieldset className={styles.plans}>
          <legend>How many?</legend>
          {plans.map(([k, title, line, x]) => (
            <label key={k} data-on={plan === k || undefined}><input type="radio" name="plan" checked={plan === k} onChange={() => setPlan(k)} /><span><strong>{title}</strong>{line}</span><span><strong>{money(x.book + x.extra)}</strong>{x.shipping ? `+ ${money(x.shipping)} shipping` : "Free shipping"}</span></label>
          ))}
        </fieldset>
        {homes === 2 && (
          <fieldset className={styles.address}>
            <legend>Where does {them} live?</legend>
            {field("name", "Full name", "name", true)}{field("line1", "Street address", "address-line1", true)}{field("line2", "Apartment, optional", "address-line2", true)}{field("city", "City", "address-level2")}{field("state", "State, like OR", "address-level1")}{field("zip", "ZIP code", "postal-code")}{field("phone", "Phone, for the carrier", "tel")}
            <p className={styles.hint}>You&apos;ll add your own address when you pay.</p>
          </fieldset>
        )}
        <fieldset className={styles.who}>
          <legend>Where should we send your pages to check?</legend>
          {account ? <p>Signed in as {account.email}.</p> : <>
            <label>Email<input id="email" type="email" value={email} autoComplete="email" placeholder="you@example.com" aria-invalid={(tried && !mailOk) || undefined} onChange={(e) => setEmail(e.target.value)} /></label>
            <p className={styles.hint}>No account needed. Use the Lovla app? <button type="button" className={styles.link} onClick={onSignIn}>Sign in</button> to use the photos you have there.</p>
          </>}
          <label><span>Anything we should know? <em>Optional</em></span><input id="note" value={note} maxLength={300} onChange={(e) => setNote(e.target.value)} /></label>
        </fieldset>
        <dl className={styles.sum}>
          <div><dt>{copies === 1 ? `One ${thing}` : `Two ${thing}s`}</dt><dd>{money(q.book + q.extra)}</dd></div>
          <div><dt>US Mail{when && <small>Arrives {when}</small>}</dt><dd>{q.shipping ? money(q.shipping) : "Free"}</dd></div>
          <div><dt>Sales tax</dt><dd>Added at payment</dd></div>
          <div><dt>Total before tax</dt><dd>{money(q.total)}</dd></div>
        </dl>
        {copies < FREE_FROM && <p className={styles.hint}>Add a second copy for {money(pair.extra)} and we&apos;ll drop the {money(SHIPPING)} shipping.</p>}
        <ol className={styles.next}>
          {coloring && <li><strong>We draw your {drawn} pictures.</strong> It takes a few minutes.</li>}
          <li><strong>You check every page.</strong> {coloring ? "We'll redraw anything that isn't right, free." : "Nothing prints until you say so."}</li>
          <li><strong>We print it and mail it.</strong> You&apos;ll get a tracking link.</li>
        </ol>
        {error && <p className={styles.warn} role="alert">{error}</p>}
      </section>
      <footer className={styles.actionBar}>
        <p><strong>{money(q.total)}</strong> <span>{q.shipping ? `includes ${money(q.shipping)} shipping` : "with free shipping"}</span></p>
        <button type="button" className={styles.primary} disabled={!!busy || stop.length > 0} onClick={() => { setTried(true); if (mailOk && secondOk) onPay({ copies, homes, email: mail, second: homes === 2 ? second : undefined, note }); else document.querySelector<HTMLElement>("[aria-invalid=true]")?.focus(); }}>{busy ?? (isPreview() ? "Pay (preview, no charge)" : "Continue to payment")}</button>
      </footer>
    </main>
  );
}
