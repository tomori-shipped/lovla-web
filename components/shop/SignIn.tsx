"use client";
import { useState } from "react";
import { call, isPreview } from "@/lib/shop/config";
import type { Account } from "./Checkout";
import Modal from "./Modal";
import styles from "./studio.module.css";

type Shot = { id: string; title: string | null; url: string };
export type SignedIn = NonNullable<Account> & { token: string };
/** The same account as the Lovla app, by emailed code. */
export default function SignIn({ account, onClose, onIn, onPhotos }: { account?: SignedIn | null; onClose: () => void; onIn: (a: SignedIn) => void; onPhotos: (f: File[]) => void }) {
  const [email, setEmail] = useState(""), [code, setCode] = useState(""), [sent, setSent] = useState(false), [msg, setMsg] = useState<string>(), [busy, setBusy] = useState(false);
  const [shots, setShots] = useState<Shot[]>(), [on, setOn] = useState<Set<string>>(new Set());
  const load = async (token: string) => setShots((await call<{ photos: Shot[] }>("/library", undefined, { authorization: `Bearer ${token}` })).photos);
  const [who, setWho] = useState(account ?? undefined);
  if (who && !shots && !busy && !msg) { setBusy(true); load(who.token).catch((e: Error) => setMsg(e.message)).finally(() => setBusy(false)); }
  const submit = async () => {
    setMsg(undefined); setBusy(true);
    try {
      if (!sent) { await call("/code", { email }); setSent(true); }
      else { const a = await call<SignedIn>("/signin", { email, code }); onIn(a); await load(a.token); setWho(a); }
    } catch (e) { setMsg((e as Error).message); }
    setBusy(false);
  };
  const bring = async () => {
    setBusy(true);
    try { onPhotos(await Promise.all((shots ?? []).filter((s) => on.has(s.id)).map(async (s) => { const b = await (await fetch(s.url)).blob(); return new File([b], `${s.title || "Lovla photo"}.jpg`, { type: b.type || "image/jpeg" }); }))); } catch { setMsg("Those photos didn't load. Please try again."); }
    setBusy(false);
  };
  return (
    <Modal title={who ? "Your Lovla photos" : "Sign in to Lovla"} onClose={onClose} foot={who && shots?.length ? <><span className={styles.hint}>{on.size} chosen</span><button type="button" className={styles.primary} disabled={!on.size || busy} onClick={() => void bring()}>{busy ? "Adding…" : "Add to my book"}</button></> : undefined}>
      {isPreview() ? <p>On the live site, people get a code by email and pick from the photos in their Lovla app. The preview isn&apos;t connected to any accounts.</p> : who ? (
        !shots ? <p>Finding your photos…</p> : !shots.length ? <p>No photos in your app yet. Close this and add some from your device.</p> : (
          <div className={styles.photoPick}>{shots.map((s) => (
            // eslint-disable-next-line @next/next/no-img-element
            <button key={s.id} type="button" aria-pressed={on.has(s.id)} aria-label={s.title ?? "Lovla photo"} onClick={() => setOn((o) => { const n = new Set(o); if (!n.delete(s.id)) n.add(s.id); return n; })}><img src={s.url} alt="" /></button>
          ))}</div>)
      ) : (
        <form className={styles.signIn} onSubmit={(e) => { e.preventDefault(); void submit(); }}>
          <p>{sent ? `If ${email} has a Lovla account, a code is on its way. It can take a minute.` : "Use the email on your Lovla account and we'll send you a code."}</p>
          {sent ? <label>Code<input key="code" id="code" inputMode="numeric" autoComplete="one-time-code" autoFocus required value={code} onChange={(e) => setCode(e.target.value)} /></label>
            : <label>Email<input key="mail" id="signin-email" type="email" autoComplete="email" autoFocus required value={email} onChange={(e) => setEmail(e.target.value)} /></label>}
          <button type="submit" className={styles.primary} disabled={busy}>{busy ? "One moment…" : sent ? "Sign in" : "Send me a code"}</button>
        </form>
      )}
      {msg && <p className={styles.warn} role="alert">{msg}</p>}
    </Modal>
  );
}
