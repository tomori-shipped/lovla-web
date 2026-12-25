"use client";
import { useEffect, useRef, type ReactNode } from "react";
import styles from "./studio.module.css";
export default function Modal({ title, children, foot, onClose, wide }: { title: string; children: ReactNode; foot?: ReactNode; onClose: () => void; wide?: boolean }) {
  const ref = useRef<HTMLDialogElement>(null);
  useEffect(() => {
    const d = ref.current;
    if (d && !d.open) d.showModal();
    document.documentElement.style.overflow = "hidden";
    return () => { document.documentElement.style.overflow = ""; };
  }, []);
  return (
    <dialog ref={ref} className={styles.modal} data-wide={wide || undefined} aria-label={title} onCancel={(e) => { e.preventDefault(); onClose(); }} onClick={(e) => { if (e.target === ref.current) onClose(); }}>
      <div className={styles.modalBody}>
        <header><h2>{title}</h2><button type="button" className={styles.quiet} onClick={onClose}>Close</button></header>
        <div className={styles.modalScroll}>{children}</div>
        {foot && <footer>{foot}</footer>}
      </div>
    </dialog>
  );
}
