/**
 * A page turn drawn from the shape of the sheet itself. Each leaf is a strip of paper that bends between
 * the spine and its outer edge. We walk along it, project every slice, and paint whichever face is showing.
 */
export type FlipOptions = {
  /** Cover, inside cover, pages…, inside back, back. Always an even number. */
  faces: number;
  binding: "spiral" | "staple";
  draw: (face: number, ctx: CanvasRenderingContext2D, w: number, h: number) => void;
  onMove?: (turned: number) => void;
  calm?: boolean;
};
type Face = { canvas: HTMLCanvasElement; used: number };
const RATIO = 11 / 8.5, TAU = Math.PI * 2;
const clamp = (v: number, a: number, b: number) => Math.min(b, Math.max(a, v));

export class Flip {
  readonly leaves: number;
  /** Leaves lying on the left. */
  turned = 0;
  private t: number[];
  /** Which way each leaf is travelling. The edge being pulled leads, and the root follows. */
  private way: number[];
  private o: FlipOptions;
  private ctx: CanvasRenderingContext2D;
  private cache = new Map<number, Face>();
  private raf = 0;
  private tick = 0;
  private W = 0; private H = 0; private vw = 0; private vh = 0; private dpr = 1;
  private single = false;
  /** Which half a phone is looking at: -1 left page, 1 right page. */
  private focus = 1;
  private cam = 1;
  private drag?: { leaf: number; x: number; y: number; start: number; moved: boolean; vx: number; lx: number; lt: number; id: number };
  private anims = new Map<number, { from: number; to: number; at: number; ms: number }>();
  private hover = -1;
  private ro: ResizeObserver;
  private dead = false;

  constructor(private canvas: HTMLCanvasElement, o: FlipOptions) {
    this.o = o;
    this.leaves = o.faces / 2;
    this.t = Array(this.leaves).fill(0);
    this.way = Array(this.leaves).fill(1);
    this.ctx = canvas.getContext("2d")!;
    this.ro = new ResizeObserver(() => this.size());
    this.ro.observe(canvas);
    canvas.addEventListener("pointerdown", this.down);
    canvas.addEventListener("pointermove", this.move);
    canvas.addEventListener("pointerup", this.up);
    canvas.addEventListener("pointercancel", this.up);
    canvas.addEventListener("pointerleave", this.leave);
    this.size();
  }
  destroy() {
    this.dead = true;
    cancelAnimationFrame(this.raf);
    this.ro.disconnect();
    const c = this.canvas;
    c.removeEventListener("pointerdown", this.down); c.removeEventListener("pointermove", this.move);
    c.removeEventListener("pointerup", this.up); c.removeEventListener("pointercancel", this.up); c.removeEventListener("pointerleave", this.leave);
    this.cache.clear();
  }
  refresh() { this.cache.clear(); this.paint(); }

  private size() {
    const r = this.canvas.getBoundingClientRect();
    if (!r.width || !r.height) return;
    this.dpr = Math.min(2, globalThis.devicePixelRatio || 1);
    this.vw = r.width; this.vh = r.height;
    this.canvas.width = Math.round(r.width * this.dpr); this.canvas.height = Math.round(r.height * this.dpr);
    this.single = r.width < 620;
    const w = this.single ? Math.min(r.width * 0.86, (r.height * 0.83) / RATIO) : Math.min(r.width * 0.455, (r.height * 0.83) / RATIO);
    if (Math.abs(w - this.W) > 0.5) { this.W = w; this.H = w * RATIO; this.cache.clear(); }
    this.paint();
  }
  private face(i: number) {
    if (i < 0 || i >= this.o.faces) return undefined;
    let f = this.cache.get(i);
    if (!f) {
      const canvas = document.createElement("canvas");
      canvas.width = Math.round(this.W * this.dpr); canvas.height = Math.round(this.H * this.dpr);
      const c = canvas.getContext("2d")!;
      this.o.draw(i, c, canvas.width, canvas.height);
      f = { canvas, used: 0 };
      this.cache.set(i, f);
      if (this.cache.size > 18) {
        const old = [...this.cache].sort((a, b) => a[1].used - b[1].used)[0];
        if (old[0] !== i) this.cache.delete(old[0]);
      }
    }
    f.used = ++this.tick;
    return f.canvas;
  }

  /* ---------- moving ---------- */
  get still() { return !this.anims.size && !this.drag; }
  next() {
    // On a phone, one page at a time, skipping the blank insides of the covers.
    if (this.single && this.focus < 0 && this.turned < this.leaves - 1) return this.look(1);
    if (this.turned < this.leaves) { this.focus = this.turned ? -1 : 1; this.go(this.turned + 1); }
  }
  prev() {
    if (this.single && this.focus > 0 && this.turned > 1) return this.look(-1);
    if (this.turned > 0) { this.focus = 1; this.go(this.turned - 1); }
  }
  private look(side: number) { this.focus = side; this.paint(); this.o.onMove?.(this.turned); }
  get side() { return this.single ? this.focus : 0; }
  go(to: number) {
    to = clamp(Math.round(to), 0, this.leaves);
    const from = this.turned;
    if (to === from) return;
    const now = performance.now(), n = Math.abs(to - from);
    if (to === 0) this.focus = 1;
    if (to === this.leaves) this.focus = -1;
    const gap = n > 1 ? Math.min(90, 620 / n) : 0;
    for (let k = 0; k < n; k++) {
      const leaf = to > from ? from + k : from - 1 - k;
      this.way[leaf] = to > from ? 1 : -1;
      this.anims.set(leaf, { from: this.t[leaf], to: to > from ? 1 : 0, at: now + k * gap, ms: this.o.calm ? 1 : n > 1 ? 620 : 820 });
    }
    this.turned = to;
    this.o.onMove?.(to);
    this.paint();
  }
  /** Lifts the cover a little so people can see it opens. */
  hint() {
    if (this.o.calm || this.turned || !this.still) return;
    this.way[0] = 1; this.anims.set(0, { from: 0, to: 0.13, at: performance.now(), ms: 520 });
    setTimeout(() => { if (!this.dead && !this.turned && !this.drag) { this.anims.set(0, { from: this.t[0], to: 0, at: performance.now(), ms: 620 }); this.paint(); } }, 560);
    this.paint();
  }
  private spine() {
    const open = this.t[0], shut = this.t[this.leaves - 1];
    const spread = this.vw / 2 - (this.W / 2) * (1 - open) + (this.W / 2) * shut;
    return this.single ? this.vw / 2 - this.cam * (this.W / 2) : spread;
  }
  private local(e: PointerEvent) { const r = this.canvas.getBoundingClientRect(); return { x: e.clientX - r.left, y: e.clientY - r.top }; }
  private down = (e: PointerEvent) => {
    if (e.button || this.drag) return;
    const { x, y } = this.local(e), cx = this.spine();
    if (y < this.vh / 2 - this.H / 2 - 20 || y > this.vh / 2 + this.H / 2 + 20 || Math.abs(x - cx) > this.W + 24) return;
    const right = x > cx, leaf = right ? this.turned : this.turned - 1;
    if (leaf < 0 || leaf >= this.leaves) return;
    this.canvas.setPointerCapture(e.pointerId);
    if (!this.anims.has(leaf)) this.way[leaf] = right ? 1 : -1;
    this.drag = { leaf, x, y, start: this.t[leaf], moved: false, vx: 0, lx: x, lt: performance.now(), id: e.pointerId };
  };
  private move = (e: PointerEvent) => {
    const { x, y } = this.local(e), d = this.drag;
    if (!d) {
      if (e.pointerType !== "mouse" || this.o.calm || !this.still) return;
      const cx = this.spine(), edge = this.W * 0.16, inY = Math.abs(y - this.vh / 2) < this.H / 2;
      const over = inY && x > cx + this.W - edge && x < cx + this.W + 8 ? this.turned : inY && x < cx - this.W + edge && x > cx - this.W - 8 ? this.turned - 1 : -1;
      this.canvas.style.cursor = inY && Math.abs(x - cx) < this.W ? "grab" : "default";
      if (over !== this.hover) this.peek(over);
      return;
    }
    if (!d.moved && Math.abs(x - d.x) < 5) return;
    if (!d.moved) { d.moved = true; this.anims.delete(d.leaf); this.canvas.style.cursor = "grabbing"; }
    const now = performance.now();
    d.vx = d.vx * 0.6 + ((x - d.lx) / Math.max(1, now - d.lt)) * 0.4; d.lx = x; d.lt = now;
    this.t[d.leaf] = this.solve(d.leaf, x);
    this.paint();
  };
  private up = (e: PointerEvent) => {
    const d = this.drag;
    if (!d || e.pointerId !== d.id) return;
    this.drag = undefined; this.hover = -1; this.canvas.style.cursor = "grab";
    const forward = d.leaf === this.turned;
    if (!d.moved) return forward ? this.next() : this.prev();
    const t = this.t[d.leaf];
    const to = Math.abs(d.vx) > 0.35 ? (d.vx < 0 ? 1 : 0) : t > 0.5 ? 1 : 0;
    this.anims.set(d.leaf, { from: t, to, at: performance.now(), ms: this.o.calm ? 1 : 260 + 420 * Math.abs(to - t) });
    const was = this.turned;
    this.turned = to ? d.leaf + 1 : d.leaf;
    if (this.turned !== was) { this.focus = to && this.turned > 1 ? -1 : 1; if (this.turned === 0) this.focus = 1; if (this.turned === this.leaves) this.focus = -1; this.o.onMove?.(this.turned); }
    this.paint();
  };
  private leave = () => { if (!this.drag && this.hover >= 0) this.peek(-1); };
  private peek(leaf: number) {
    const was = this.hover, now = performance.now();
    this.hover = leaf;
    if (was >= 0) this.anims.set(was, { from: this.t[was], to: was < this.turned ? 1 : 0, at: now, ms: 260 });
    if (leaf >= 0 && leaf < this.leaves) this.way[leaf] = leaf < this.turned ? -1 : 1;
    if (leaf >= 0 && leaf < this.leaves) this.anims.set(leaf, { from: this.t[leaf], to: leaf < this.turned ? 0.965 : 0.035, at: now, ms: 260 });
    this.paint();
  }

  /* ---------- the shape of a sheet ---------- */
  private stiff(leaf: number) { return leaf === 0 || leaf === this.leaves - 1; }
  private profile(leaf: number, t: number, steps: number) {
    const lift = Math.sin(Math.PI * t), c = (this.stiff(leaf) ? 0.07 : 0.74) * lift * this.way[leaf];
    const root = Math.PI * t - c, tip = Math.PI * t + c;
    const g = this.o.binding === "spiral" ? this.W * 0.012 : 0, f = this.W * 6.6;
    let x = g * Math.cos(root), z = g * Math.sin(root);
    const pts = new Float64Array((steps + 1) * 3), ds = (this.W - g) / steps;
    for (let i = 0; i <= steps; i++) {
      const u = i / steps, a = root + (tip - root) * (1 - (1 - u) ** 1.7);
      const k = f / (f - z);
      pts[i * 3] = x * k; pts[i * 3 + 1] = k; pts[i * 3 + 2] = a;
      x += Math.cos(a) * ds; z += Math.sin(a) * ds;
    }
    return pts;
  }
  /** Finds how far a leaf is turned when its edge sits under the pointer. */
  private solve(leaf: number, px: number) {
    const cx = this.spine(), want = px - cx;
    let lo = 0.004, hi = 0.996;
    for (let i = 0; i < 18; i++) {
      const m = (lo + hi) / 2, p = this.profile(leaf, m, 24);
      if (p[24 * 3] > want) lo = m; else hi = m;
    }
    return (lo + hi) / 2;
  }

  /* ---------- painting ---------- */
  private paint = () => { if (!this.raf && !this.dead) this.raf = requestAnimationFrame(this.frame); };
  private frame = (now: number) => {
    this.raf = 0;
    for (const [leaf, a] of this.anims) {
      const u = clamp((now - a.at) / a.ms, 0, 1);
      const s = u < 0.5 ? 4 * u ** 3 : 1 - (-2 * u + 2) ** 3 / 2;
      this.t[leaf] = a.from + (a.to - a.from) * s;
      if (u >= 1) { this.t[leaf] = a.to; this.anims.delete(leaf); }
    }
    let moving = this.anims.size > 0;
    if (this.single) {
      const d = this.focus - this.cam;
      if (Math.abs(d) > 0.002) { this.cam = this.o.calm ? this.focus : this.cam + d * 0.16; moving = true; } else this.cam = this.focus;
    }
    this.scene();
    if (moving) this.paint(); else this.warm();
  };
  private warm() {
    const near = [2 * this.turned, 2 * this.turned - 1, 2 * this.turned + 1, 2 * this.turned + 2, 2 * this.turned - 2, 2 * this.turned - 3].filter((i) => i >= 0 && i < this.o.faces && !this.cache.has(i));
    if (near.length) setTimeout(() => { if (!this.dead && this.still) { this.face(near[0]); this.warm(); } }, 30);
  }
  private scene() {
    const { ctx, W, H, dpr } = this;
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    ctx.clearRect(0, 0, this.vw, this.vh);
    if (!W) return;
    const cx = this.spine(), top = this.vh / 2 - H / 2;
    const flying: number[] = [];
    this.t.forEach((t, i) => { if (t > 0.0005 && t < 0.9995) flying.push(i); });
    const lo = flying.length ? flying[0] : this.turned, hi = flying.length ? flying[flying.length - 1] + 1 : this.turned;
    const leftLeaves = lo, rightLeaves = this.leaves - hi;
    const g = this.o.binding === "spiral" ? W * 0.012 : 0;
    // Ground shadow
    ctx.save();
    ctx.shadowColor = "rgba(45,14,46,.32)"; ctx.shadowBlur = W * 0.09 * dpr; ctx.shadowOffsetY = W * 0.035 * dpr;
    ctx.fillStyle = "#cbbccb";
    if (leftLeaves) ctx.fillRect(cx - W + 2, top + 3, W - 4, H - 4);
    if (rightLeaves) ctx.fillRect(cx + 2, top + 3, W - 4, H - 4);
    ctx.restore();
    this.stack(cx, top, -1, leftLeaves); this.stack(cx, top, 1, rightLeaves);
    if (leftLeaves) this.flat(2 * lo - 1, cx - W, top, W - g, -1);
    if (rightLeaves) this.flat(2 * hi, cx + g, top, W - g, 1);
    if (flying.length) this.shade(flying, cx, top, leftLeaves > 0, rightLeaves > 0);
    // Leaves on the right are painted from the back forward, then those on the left the other way.
    const right = flying.filter((i) => this.t[i] <= 0.5).reverse(), left = flying.filter((i) => this.t[i] > 0.5);
    const all = [...right, ...left], under = all.filter((i) => !this.arches(i)), over = all.filter((i) => this.arches(i));
    for (const i of under) this.leaf(i, cx, top);
    if (this.o.binding === "spiral") this.coil(cx, top, leftLeaves > 0 || left.length > 0, rightLeaves > 0 || right.length > 0);
    // A page arching over the spine hides the rings.
    for (const i of over) this.leaf(i, cx, top);
  }
  private arches(i: number) {
    const p = this.profile(i, this.t[i], 24), edge = p[72], m = this.W * 0.035;
    let lo = 0, hi = 0;
    for (let k = 0; k <= 24; k++) { lo = Math.min(lo, p[k * 3]); hi = Math.max(hi, p[k * 3]); }
    return (hi > m && edge < m) || (lo < -m && edge > -m);
  }
  private stack(cx: number, top: number, side: number, n: number) {
    if (n < 2) return;
    const { ctx, W, H } = this, sheets = Math.min(9, Math.ceil(n / 2));
    for (let j = sheets; j > 0; j--) {
      const off = j * Math.max(0.55, W * 0.0016);
      ctx.fillStyle = j % 2 ? "#fbf8fb" : "#d9cdd9";
      ctx.fillRect(side > 0 ? cx : cx - W - off, top + off * 0.75, W + off, H);
    }
  }
  private flat(i: number, x: number, y: number, w: number, side: number) {
    const f = this.face(i); if (!f) return;
    const { ctx, H, W } = this, k = f.width / W, cut = (W - w) * k;
    ctx.drawImage(f, side > 0 ? cut : 0, 0, f.width - cut, f.height, x, y, w, H);
    const gut = ctx.createLinearGradient(side > 0 ? x : x + w, 0, side > 0 ? x + w * 0.16 : x + w * 0.84, 0);
    const deep = this.o.binding === "spiral" ? 0.13 : 0.26;
    gut.addColorStop(0, `rgba(40,16,40,${deep})`); gut.addColorStop(0.35, `rgba(40,16,40,${deep * 0.3})`); gut.addColorStop(1, "rgba(40,16,40,0)");
    ctx.fillStyle = gut; ctx.fillRect(x, y, w, H);
  }
  private shade(flying: number[], cx: number, top: number, left: boolean, right: boolean) {
    const { ctx, W, H } = this;
    for (const i of flying) {
      const t = this.t[i], p = this.profile(i, t, 24), edge = cx + p[24 * 3], s = Math.sin(Math.PI * t);
      const reach = W * (0.1 + 0.34 * s);
      if (right && edge > cx - W * 0.1) {
        const x0 = Math.max(cx, edge), g = ctx.createLinearGradient(x0, 0, x0 + reach, 0);
        g.addColorStop(0, `rgba(35,12,38,${0.3 * s + 0.05})`); g.addColorStop(1, "rgba(35,12,38,0)");
        ctx.fillStyle = g; ctx.fillRect(x0, top, Math.min(reach, cx + W - x0), H);
      }
      if (left && edge < cx + W * 0.1) {
        const x0 = Math.min(cx, edge), g = ctx.createLinearGradient(x0, 0, x0 - reach, 0);
        g.addColorStop(0, `rgba(35,12,38,${0.3 * s + 0.05})`); g.addColorStop(1, "rgba(35,12,38,0)");
        ctx.fillStyle = g; const x1 = Math.max(cx - W, x0 - reach); ctx.fillRect(x1, top, x0 - x1, H);
      }
    }
  }
  private leaf(i: number, cx: number, top: number) {
    const { ctx, W, H } = this, t = this.t[i];
    const front = this.face(2 * i), back = this.face(2 * i + 1);
    if (!front || !back) return;
    const steps = Math.round(clamp(W, 120, 720)), p = this.profile(i, t, steps), q = this.dpr;
    const mid = top + H / 2, g = this.o.binding === "spiral" ? 0.012 : 0, fw = front.width, fh = front.height;
    // Slices start and end on whole pixels, so they meet exactly: no seams, and no doubled shading.
    let from = 0, x0 = Math.round((cx + p[0]) * q);
    for (let s = 1; s <= steps; s++) {
      const x1 = Math.round((cx + p[s * 3]) * q);
      if (x1 === x0) continue;
      const showFront = x1 > x0, k = (p[from * 3 + 1] + p[s * 3 + 1]) / 2, a = (p[from * 3 + 2] + p[s * 3 + 2]) / 2;
      const u0 = g + ((1 - g) * from) / steps, u1 = g + ((1 - g) * s) / steps;
      const X = Math.min(x0, x1) / q, w = Math.abs(x1 - x0) / q, h = H * k, y = mid - h / 2 - (k - 1) * H * 0.05;
      const sx = (showFront ? u0 : 1 - u1) * fw;
      ctx.drawImage(showFront ? front : back, clamp(sx, 0, fw - 1), 0, Math.min(Math.max(1, (u1 - u0) * fw), fw - clamp(sx, 0, fw - 1)), fh, X, y, w, h);
      const dark = clamp((showFront ? 1 - Math.cos(a) : 1 + Math.cos(a)) * 0.3, 0, 0.42);
      if (dark > 0.008) { ctx.fillStyle = `rgba(38,14,42,${dark.toFixed(3)})`; ctx.fillRect(X, y, w, h); }
      const glow = Math.exp(-(((a - (showFront ? 0.55 : 2.35)) / 0.32) ** 2)) * 0.17 * Math.sin(Math.PI * t);
      if (glow > 0.008) { ctx.fillStyle = `rgba(255,255,255,${glow.toFixed(3)})`; ctx.fillRect(X, y, w, h); }
      from = s; x0 = x1;
    }
    const e = steps * 3, ek = p[e + 1], eh = H * ek;
    ctx.fillStyle = "rgba(60,30,62,.28)"; ctx.fillRect(cx + p[e] - 0.4, mid - eh / 2 - (ek - 1) * H * 0.05, 0.8, eh);
  }
  private coil(cx: number, top: number, left: boolean, right: boolean) {
    const { ctx, W, H } = this, n = 38, pitch = H / n, r = W * 0.021, lw = Math.max(1.3, W * 0.0062);
    ctx.lineCap = "round";
    for (let i = 0; i < n; i++) {
      const y = top + pitch * (i + 0.5), hx = W * 0.026;
      ctx.fillStyle = "rgba(38,16,40,.55)";
      for (const [on, s] of [[left, -1], [right, 1]] as const) if (on) { ctx.beginPath(); ctx.ellipse(cx + s * hx, y, W * 0.0055, W * 0.0055, 0, 0, TAU); ctx.fill(); }
      const x0 = left ? cx - hx : cx - r * 0.62, x1 = right ? cx + hx : cx + r * 0.62;
      const path = () => { ctx.beginPath(); ctx.moveTo(x0, y + pitch * 0.1); ctx.bezierCurveTo(x0 + (x1 - x0) * 0.12, y - pitch * 0.42, x1 - (x1 - x0) * 0.12, y - pitch * 0.5, x1, y - pitch * 0.06); };
      ctx.strokeStyle = "rgba(38,16,40,.22)"; ctx.lineWidth = lw * 1.5; ctx.save(); ctx.translate(lw * 0.5, lw * 0.9); path(); ctx.stroke(); ctx.restore();
      ctx.strokeStyle = "#2b2530"; ctx.lineWidth = lw; path(); ctx.stroke();
      ctx.strokeStyle = "rgba(255,255,255,.5)"; ctx.lineWidth = lw * 0.3; ctx.save(); ctx.translate(0, -lw * 0.22); path(); ctx.stroke(); ctx.restore();
    }
  }
}
