"use client";
import { useEffect, useMemo, useRef, useState, type PointerEvent as PE } from "react";
import { crop, fill, mainPhoto, shift, color as resolve } from "@/lib/shop/render";
import { allPages, backToBack, MAX_SPREADS, patchLayer, patchPage, relayout, theme } from "@/lib/shop/book";
import { templateFor } from "@/lib/shop/templates";
import { FONTS } from "@/lib/shop/fonts";
import { clamp, PAGE_H, PAGE_W, uid } from "@/lib/shop/types";
import type { Book, FontKey, Layer, Page, PhotoLayer, Side, StickerLayer, TextLayer } from "@/lib/shop/types";
import { asset } from "@/lib/shop/config";
import PageCanvas from "./PageCanvas";
import { STICKERS } from "./assets";
import { photoSrc } from "./Setup";
import styles from "./studio.module.css";

export type Spot = { page: string; layer: string };
type Change = (fn: (b: Book) => Book, key?: string) => void;
type View = { page: Page; side?: Side; n: number };

/** One page with handles over it. The drawing underneath is the same one that goes to the printer. */
function EditPage({ book, view, width, spot, onSpot, onChange, onEmpty }: { book: Book; view: View; width: number; spot?: Spot; onSpot: (s?: Spot) => void; onChange: Change; onEmpty: (s: Spot) => void }) {
  const { page, side, n } = view, k = width / PAGE_W, dx = shift(page, side);
  const act = useRef<{ mode: "move" | "size" | "pan" | "turn"; x: number; y: number; l: Layer; moved: boolean; ax: number; ay: number } | null>(null);
  const start = (e: PE, l: Layer, mode: "move" | "size" | "pan" | "turn") => {
    e.stopPropagation(); e.currentTarget.setPointerCapture(e.pointerId);
    const r = (e.currentTarget.closest("[data-layer]") as HTMLElement).getBoundingClientRect();
    act.current = { mode, x: e.clientX, y: e.clientY, l, moved: false, ax: r.left + r.width / 2, ay: r.top + r.height / 2 };
    onSpot({ page: page.id, layer: l.id });
  };
  const move = (e: PE) => {
    const a = act.current; if (!a) return;
    const mx = (e.clientX - a.x) / k, my = (e.clientY - a.y) / k;
    if (!a.moved && Math.hypot(mx, my) * k < 4) return;
    a.moved = true;
    const { l } = a; let patch: Partial<Layer> = {};
    if (a.mode === "move") patch = { x: clamp(l.x + mx, -l.w * 0.6, PAGE_W - l.w * 0.4), y: clamp(l.y + my, -l.h * 0.6, PAGE_H - l.h * 0.4) };
    if (a.mode === "size") {
      const s = Math.max(0.25, (l.w + mx) / l.w);
      patch = l.kind === "text" ? { w: Math.max(0.6, l.w + mx), h: Math.max(0.3, l.h + my) } : { w: l.w * s, h: l.h * s };
    }
    if (a.mode === "turn") { const at = (Math.atan2(e.clientY - a.ay, e.clientX - a.ax) * 180) / Math.PI - 90; patch = { r: Math.abs(at) < 3 ? 0 : Math.round(at) }; }
    if (a.mode === "pan" && l.kind === "photo") {
      const ph = book.photos.find((p) => p.id === l.photoId); if (!ph) return;
      const c = crop(l, ph.w, ph.h), scale = c.sw / l.w;
      patch = { cx: ph.w - c.sw > 1 ? clamp(l.cx - (mx * scale) / (ph.w - c.sw), 0, 1) : l.cx, cy: ph.h - c.sh > 1 ? clamp(l.cy - (my * scale) / (ph.h - c.sh), 0, 1) : l.cy } as Partial<PhotoLayer>;
    }
    onChange((b) => patchLayer(b, page.id, l.id, patch), `drag-${l.id}-${a.x}-${a.y}`);
  };
  const end = (l: Layer) => { const a = act.current; act.current = null; if (a && !a.moved && l.kind === "photo" && !l.photoId) onEmpty({ page: page.id, layer: l.id }); };
  return (
    <div className={styles.sheet} style={{ width, height: (width * PAGE_H) / PAGE_W }}>
      <PageCanvas book={book} page={page} side={side} n={n} width={width} label={page.role === "words" ? "Words page" : page.role === "picture" ? "Picture page" : "Page"} />
      {page.layers.map((l) => {
        if (l.lock) return null;
        const on = spot?.layer === l.id, name = l.kind === "text" ? (l.role === "note" && !l.text ? "Write something here" : `Text: ${fill(l.text, book, n, mainPhoto(book, page)).slice(0, 40)}`) : l.kind === "photo" ? "Photo" : "Sticker";
        const panning = l.kind === "photo" && !!l.photoId && l.role !== "added";
        return (
          <div key={l.id} data-layer data-on={on || undefined} data-kind={l.kind} data-empty={(l.kind === "text" && !l.text.trim()) || undefined} className={styles.spot} role="button" tabIndex={0} aria-label={name} aria-pressed={on}
            style={{ left: (l.x + (l.bleed ? 0 : dx)) * k, top: l.y * k, width: l.w * k, height: l.h * k, transform: l.r ? `rotate(${l.r}deg)` : undefined }}
            onPointerDown={(e) => start(e, l, panning ? "pan" : "move")} onPointerMove={move} onPointerUp={() => end(l)} onPointerCancel={() => end(l)}
            onKeyDown={(e) => {
              if (e.target !== e.currentTarget) return;
              const step = e.shiftKey ? 0.25 : 0.05, d = { ArrowLeft: [-step, 0], ArrowRight: [step, 0], ArrowUp: [0, -step], ArrowDown: [0, step] }[e.key];
              if (e.key === "Enter" || e.key === " ") { e.preventDefault(); onSpot({ page: page.id, layer: l.id }); if (l.kind === "photo") onEmpty({ page: page.id, layer: l.id }); }
              else if (d) { e.preventDefault(); onChange((b) => patchLayer(b, page.id, l.id, { x: l.x + d[0], y: l.y + d[1] }), `key-${l.id}`); }
            }}>
            {l.kind === "photo" && (l.view === "art" || l.view === "split") && l.photoId && !book.photos.find((p) => p.id === l.photoId)?.line && l.w > 3 && <span className={styles.will}>Prints as a coloring page</span>}
            {on && <>
              {panning && <span className={styles.grip} onPointerDown={(e) => start(e, l, "move")} onPointerMove={move} onPointerUp={() => end(l)}>Move frame</span>}
              <span className={styles.corner} onPointerDown={(e) => start(e, l, "size")} onPointerMove={move} onPointerUp={() => end(l)} aria-hidden="true" />
              {l.role === "added" && <span className={styles.turn} onPointerDown={(e) => start(e, l, "turn")} onPointerMove={move} onPointerUp={() => end(l)} aria-hidden="true" />}
            </>}
          </div>
        );
      })}
    </div>
  );
}

const Color = ({ book, value, onPick }: { book: Book; value?: string; onPick: (c: string) => void }) => {
  const t = theme(book);
  return (
    <div className={styles.colors} role="group" aria-label="Color">
      {(["ink", "accent", "pop", "tint", "paper"] as const).map((c) => <button key={c} type="button" aria-label={c} aria-pressed={(value ?? "ink") === c} style={{ background: t[c] }} onClick={() => onPick(c)} />)}
      <label style={{ background: resolve(value, t) }}><input type="color" aria-label="Any color" value={/^#[0-9a-f]{6}$/i.test(resolve(value, t)) ? resolve(value, t) : "#000000"} onChange={(e) => onPick(e.target.value)} /></label>
    </div>
  );
};

export default function Editor({ book, at, onAt, onChange, onMore, problems }: { book: Book; at: number; onAt: (i: number) => void; onChange: Change; onMore: () => void; problems: { spread?: number; stops: boolean }[] }) {
  const t = templateFor(book.template), total = book.spreads.length;
  const [spot, setSpot] = useState<Spot>();
  const [picking, setPicking] = useState(false);
  const [box, setBox] = useState({ w: 0, h: 0 });
  const [from, setFrom] = useState<number>();
  const [sheet, setSheet] = useState(false);
  const [half, setHalf] = useState<"words" | "picture">("words");
  const stage = useRef<HTMLDivElement>(null), words = useRef<HTMLTextAreaElement>(null);
  useEffect(() => {
    if (!stage.current) return;
    const ro = new ResizeObserver(([e]) => setBox({ w: e.contentRect.width, h: e.contentRect.height }));
    ro.observe(stage.current); return () => ro.disconnect();
  }, []);
  const spread = book.spreads[at];
  const narrow = box.w > 0 && box.w < 560;
  const pair: View[] = useMemo(() => {
    if (at < 0) return [{ page: book.cover, n: 0 }];
    if (at >= total) return [{ page: book.last, side: "R" as Side, n: 0 }];
    const s = book.spreads[at], w = { page: s.words, n: at + 1 }, p = { page: s.picture, n: at + 1 };
    return s.swap ? [{ ...p, side: "L" }, { ...w, side: "R" }] : [{ ...w, side: "L" }, { ...p, side: "R" }];
  }, [book, at, total]);
  const views = narrow && pair.length > 1 ? pair.filter((v) => v.page.role === half) : pair;
  const width = Math.floor(Math.max(120, Math.min((box.w - 8) / views.length, ((box.h - 8) * PAGE_W) / PAGE_H, 640)));
  const page = views.find((v) => v.page.id === spot?.page)?.page, layer = page?.layers.find((l) => l.id === spot?.layer);
  const pick = (s?: Spot) => { setSpot(s); setPicking(false); if (s) setSheet(true); };
  const jump = (i: number) => { setSpot(undefined); setPicking(false); onAt(i); };
  const edit = (patch: Partial<Layer>, key?: string) => page && layer && onChange((b) => patchLayer(b, page.id, layer.id, patch), key && `${key}-${layer.id}`);
  const remove = () => { if (!page || !layer) return; onChange((b) => patchPage(b, page.id, (p) => ({ ...p, layers: p.layers.filter((l) => l.id !== layer.id) }))); setSpot(undefined); };
  const add = (l: Layer, to: Page) => { onChange((b) => patchPage(b, to.id, (p) => ({ ...p, layers: [...p.layers, l] }))); setSpot({ page: to.id, layer: l.id }); };
  const target = page ?? views[0].page;
  const used = useMemo(() => new Set(allPages(book).flatMap((p) => p.layers.flatMap((l) => (l.kind === "photo" && l.photoId ? [l.photoId] : [])))), [book]);
  const setPhoto = (id: string) => {
    if (!page || !layer) return;
    const linked = spread && page.id === spread.picture.id && layer.id === page.layers.find((l) => l.kind === "photo")?.id;
    onChange((b) => {
      let next = patchLayer(b, page.id, layer.id, { photoId: id, zoom: 1, cx: 0.5, cy: 0.38 } as Partial<PhotoLayer>);
      // The small reference photo on the words page follows the big one.
      if (linked) next = patchPage(next, spread.words.id, (p) => ({ ...p, layers: p.layers.map((l) => (l.kind === "photo" ? { ...l, photoId: id, zoom: 1, cx: 0.5, cy: 0.38 } : l)) }));
      return next;
    });
  };
  const reorder = (a: number, b: number) => { if (a === b) return; onChange((x) => { const s = [...x.spreads]; const [m] = s.splice(a, 1); s.splice(b, 0, m); return { ...x, spreads: s }; }); jump(b); };
  const thumbW = 46;
  const looks = useMemo(() => ({ words: spread ? t.words.map((d) => ({ d, alt: relayout(book, at, "words", d.key) })) : [], picture: spread ? t.pictures.map((d) => ({ d, alt: relayout(book, at, "picture", d.key) })) : [] }), [book, at, spread, t]);

  return (
    <div className={styles.editor}>
      <div className={styles.stageWrap}>
        <div ref={stage} className={styles.stage} onPointerDown={(e) => { if (e.target === e.currentTarget) { setSpot(undefined); setSheet(false); } }}>
          {box.w > 0 && <div className={styles.open} data-binding={book.product} data-pages={views.length}>
            {views.map((v) => <EditPage key={v.page.id} book={book} view={v} width={width} spot={spot} onSpot={pick} onChange={onChange} onEmpty={(s) => { setSpot(s); setPicking(true); setSheet(true); }} />)}
          </div>}
        </div>
        <div className={styles.under}>
          <button type="button" className={styles.quiet} disabled={at < 0} onClick={() => jump(at - 1)}>Previous</button>
          <span>{at < 0 ? "Cover" : at >= total ? "Last page" : `Spread ${at + 1} of ${total}`}</span>
          <button type="button" className={styles.quiet} disabled={at >= total} onClick={() => jump(at + 1)}>Next</button>
          {narrow && spread && <button type="button" className={`${styles.quiet} ${styles.phone}`} onClick={() => { setSpot(undefined); setHalf(half === "words" ? "picture" : "words"); }}>{half === "words" ? "See the picture" : "See the words"}</button>}
          <button type="button" className={`${styles.quiet} ${styles.phone}`} onClick={() => { setSpot(undefined); setSheet(true); }}>Layouts</button>
          {spread && <>
            <i />
            <button type="button" className={styles.quiet} onClick={() => onChange((b) => ({ ...b, spreads: b.spreads.map((s, k) => (k === at ? { ...s, swap: !s.swap } : s)) }))}>Swap sides</button>
            <button type="button" className={styles.quiet} disabled={at === 0} onClick={() => reorder(at, at - 1)}>Move earlier</button>
            <button type="button" className={styles.quiet} disabled={at === total - 1} onClick={() => reorder(at, at + 1)}>Move later</button>
            <button type="button" className={styles.quiet} disabled={total <= 1} onClick={() => { onChange((b) => ({ ...b, spreads: b.spreads.filter((_, k) => k !== at) })); jump(Math.max(0, at - 1)); }}>Remove</button>
          </>}
        </div>
      </div>

      <aside className={styles.panel} data-open={sheet || undefined} aria-label="Edit">
        <button type="button" className={styles.panelClose} onClick={() => { setSheet(false); setSpot(undefined); }}>Done</button>
        {layer?.kind === "text" && page ? (
          <TextPanel key={layer.id} book={book} page={page} layer={layer} n={at + 1} area={words} edit={edit} remove={remove} />
        ) : layer?.kind === "photo" ? (
          <section>
            <h2>{picking || !layer.photoId ? "Choose a photo" : "Photo"}</h2>
            <div className={styles.photoPick}>
              {book.photos.map((p) => (
                // eslint-disable-next-line @next/next/no-img-element
                <button key={p.id} type="button" aria-pressed={layer.photoId === p.id} data-used={used.has(p.id) || undefined} onClick={() => setPhoto(p.id)} aria-label={`Use ${p.name}`}><img src={photoSrc(p)} alt="" /></button>
              ))}
              <button type="button" className={styles.addMore} onClick={onMore}>Add more</button>
            </div>
            {layer.photoId && <>
              <label className={styles.slider}>Zoom<input type="range" min={1} max={4} step={0.02} value={layer.zoom} onChange={(e) => edit({ zoom: Number(e.target.value) } as Partial<PhotoLayer>, "zoom")} /></label>
              <p className={styles.hint}>Drag the picture on the page to choose what shows.</p>
              <h3>Print it as</h3>
              <div className={styles.segments}>{((book.product === "coloring" ? [["art", "Coloring page"], ["color", "Photo"], ["mono", "Black and white"]] : [["color", "Photo"], ["mono", "Black and white"]]) as [PhotoLayer["view"], string][]).map(([v, label]) => <button key={v} type="button" aria-pressed={layer.view === v || (layer.view === "split" && v === "art")} onClick={() => edit({ view: v } as Partial<PhotoLayer>)}>{label}</button>)}</div>
              {page?.role === "cover" && book.product === "coloring" && <button type="button" className={styles.link} onClick={() => edit({ view: "split" } as Partial<PhotoLayer>)}>Half photo, half coloring page</button>}
            </>}
            {layer.role === "added" && <button type="button" className={styles.link} onClick={remove}>Remove this photo</button>}
          </section>
        ) : layer?.kind === "sticker" ? (
          <section><h2>Sticker</h2><StickerRow onPick={(name) => edit({ name } as Partial<StickerLayer>)} /><p className={styles.hint}>Drag to move. Pull the corner to resize, or the top handle to turn it.</p><button type="button" className={styles.link} onClick={remove}>Remove sticker</button></section>
        ) : (
          <section>
            <h2>{at < 0 ? "Cover" : at >= total ? "Last page" : "This spread"}</h2>
            <p className={styles.hint}>Tap any words or picture to change it.</p>
            {spread && <>
              <h3>Words page</h3>
              <div className={styles.layouts}>{looks.words.map(({ d, alt }) => <button key={d.key} type="button" aria-pressed={spread.words.design === d.key} onClick={() => onChange((b) => relayout(b, at, "words", d.key))}><PageCanvas book={alt} page={alt.spreads[at].words} side="L" n={at + 1} width={74} label={d.label} /><span>{d.label}</span></button>)}</div>
              <h3>Picture page</h3>
              <div className={styles.layouts}>{looks.picture.map(({ d, alt }) => <button key={d.key} type="button" aria-pressed={spread.picture.design === d.key} onClick={() => onChange((b) => relayout(b, at, "picture", d.key))}><PageCanvas book={alt} page={alt.spreads[at].picture} side="R" n={at + 1} width={74} label={d.label} /><span>{d.label}</span></button>)}</div>
            </>}
            <h3>Add to {target.role === "words" ? "the words page" : "this page"}</h3>
            <div className={styles.segments}>
              <button type="button" onClick={() => add({ id: uid(), kind: "text", role: "added", text: "Your words", font: "scribble", size: 28, x: 2, y: 4.5, w: 4, h: 1, align: "center" }, target)}>Text</button>
              <button type="button" onClick={() => { add({ id: uid(), kind: "photo", role: "added", x: 2.6, y: 3.6, w: 2.4, h: 3.2, view: "color", frame: "print", r: -3, zoom: 1, cx: 0.5, cy: 0.38 }, target); setPicking(true); }}>Photo</button>
            </div>
            <StickerRow onPick={(name) => add({ id: uid(), kind: "sticker", role: "added", name, x: 5, y: 8.2, w: 2, h: 2, r: 0 }, target)} />
            <h3>Whole book</h3>
            <div className={styles.segments}>
              <button type="button" aria-pressed={book.spreads.every((s) => !s.swap)} onClick={() => onChange((b) => ({ ...b, spreads: b.spreads.map((s) => ({ ...s, swap: false })) }))}>Words left</button>
              <button type="button" aria-pressed={total > 0 && book.spreads.every((s) => s.swap)} onClick={() => onChange((b) => ({ ...b, spreads: b.spreads.map((s) => ({ ...s, swap: true })) }))}>Words right</button>
            </div>
            <div className={styles.themes} role="group" aria-label="Colors">{t.themes.map((c, i) => <button key={c.name} type="button" aria-pressed={book.theme === i} onClick={() => onChange((b) => ({ ...b, theme: i }))}><i style={{ background: `linear-gradient(135deg, ${c.accent} 50%, ${c.pop} 50%)` }} />{c.name}</button>)}</div>
            {backToBack(book) && <p className={styles.warn}>Two pictures share one sheet, so marker could show through. Keep the words on the same side all the way through to avoid it.</p>}
          </section>
        )}
      </aside>

      <nav className={styles.film} aria-label="All pages">
        <button type="button" aria-current={at < 0 || undefined} onClick={() => jump(-1)}><span><PageCanvas book={book} page={book.cover} width={thumbW} label="Cover" /></span>Cover</button>
        {book.spreads.map((s, i) => {
          const pair = s.swap ? [s.picture, s.words] : [s.words, s.picture], bad = problems.some((p) => p.stops && p.spread === i);
          return (
            <button key={s.id} type="button" draggable aria-current={at === i || undefined} data-bad={bad || undefined} data-drop={from !== undefined && from !== i ? "" : undefined}
              onDragStart={(e) => { setFrom(i); e.dataTransfer.effectAllowed = "move"; }} onDragOver={(e) => { if (from !== undefined) e.preventDefault(); }} onDragEnd={() => setFrom(undefined)} onDrop={(e) => { e.preventDefault(); if (from !== undefined) reorder(from, i); setFrom(undefined); }}
              onClick={() => jump(i)}>
              <span><PageCanvas book={book} page={pair[0]} side="L" n={i + 1} width={thumbW} label={`Spread ${i + 1}, left`} /><PageCanvas book={book} page={pair[1]} side="R" n={i + 1} width={thumbW} label={`Spread ${i + 1}, right`} /></span>{bad ? "Needs a photo" : i + 1}
            </button>
          );
        })}
        <button type="button" aria-current={at >= total || undefined} onClick={() => jump(total)}><span><PageCanvas book={book} page={book.last} side="R" width={thumbW} label="Last page" /></span>Last</button>
        {total < MAX_SPREADS && <button type="button" className={styles.filmAdd} onClick={onMore}><span>Add photos</span></button>}
      </nav>
    </div>
  );
}
function StickerRow({ onPick }: { onPick: (name: string) => void }) {
  // eslint-disable-next-line @next/next/no-img-element
  return <div className={styles.stickers}>{STICKERS.map((s) => <button key={s} type="button" aria-label={`Add ${s.replace("-", " ")} sticker`} onClick={() => onPick(s)}><img src={asset(`/shop/stickers/${s}.webp`)} alt="" /></button>)}</div>;
}
function TextPanel({ book, page, layer, n, area, edit, remove }: { book: Book; page: Page; layer: TextLayer; n: number; area: React.RefObject<HTMLTextAreaElement | null>; edit: (p: Partial<Layer>, key?: string) => void; remove: () => void }) {
  // Show real names instead of {A}. Names stay linked until someone types over them.
  const [text, setText] = useState(() => fill(layer.text, book, n, mainPhoto(book, page)));
  useEffect(() => { if (window.matchMedia("(min-width: 900px)").matches) area.current?.focus({ preventScroll: true }); }, [area]);
  const note = layer.role === "note";
  return (
    <section>
      <h2>{note ? "Your words" : "Text"}</h2>
      <textarea id="page-text" ref={area} value={text} rows={note ? 7 : 3} maxLength={2000} placeholder={note ? "Type it now, or leave it blank and write it in by hand when the book arrives." : ""} onChange={(e) => { setText(e.target.value); edit({ text: e.target.value } as Partial<TextLayer>, "type"); }} />
      <h3>Lettering</h3>
      <div className={styles.fonts}>{(Object.keys(FONTS) as FontKey[]).map((f) => <button key={f} type="button" aria-pressed={layer.font === f} style={{ fontFamily: `"${FONTS[f].family}"` }} onClick={() => edit({ font: f, bold: false, italic: false } as Partial<TextLayer>)}>{FONTS[f].label}</button>)}</div>
      <label className={styles.slider}>Size<input type="range" min={8} max={Math.max(120, layer.size)} value={layer.size} onChange={(e) => edit({ size: Number(e.target.value) } as Partial<TextLayer>, "size")} /></label>
      <div className={styles.segments}>{(["left", "center", "right"] as const).map((a) => <button key={a} type="button" aria-pressed={(layer.align ?? "left") === a} onClick={() => edit({ align: a } as Partial<TextLayer>)}>{a[0].toUpperCase() + a.slice(1)}</button>)}</div>
      <Color book={book} value={layer.color} onPick={(c) => edit({ color: c } as Partial<TextLayer>)} />
      {layer.role === "added" ? <button type="button" className={styles.link} onClick={remove}>Remove this text</button> : text && <button type="button" className={styles.link} onClick={() => { setText(""); edit({ text: "" } as Partial<TextLayer>); }}>{note ? "Clear it and keep the lines" : "Clear this text"}</button>}
    </section>
  );
}
