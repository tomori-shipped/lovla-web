"use client";
import { useState } from "react";
import { call } from "@/lib/shop/config";
import styles from "./studio.module.css";
export default function Unsubscribe() {
  const [state, setState] = useState<"ask" | "done" | string>("ask");
  const stop = async () => {
    const h = new URLSearchParams(window.location.hash.slice(1));
    try { await call("/stop", { email: h.get("e"), token: h.get("t") }); setState("done"); } catch { setState("That link has expired. Reply to any of our emails and we'll take you off the list."); }
  };
  return (
    <div className={styles.studio}><main className={styles.lone}>
      <h1>{state === "done" ? "You're off the list." : "Stop these emails?"}</h1>
      <p>{state === "done" ? "We'll only write if you have an order on the way." : state === "ask" ? "You'll still hear from us about any order you've placed." : state}</p>
      {state === "ask" && <button type="button" className={styles.primary} onClick={() => void stop()}>Unsubscribe</button>}
    </main></div>
  );
}
