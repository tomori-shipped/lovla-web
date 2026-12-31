// Checks page order, templates, prices and what the server accepts. Run: node scripts/check-shop.mjs
import assert from "node:assert/strict";
import { registerHooks } from "node:module";
registerHooks({ resolve: (s, c, next) => next(s.startsWith(".") && !/\.\w+$/.test(s) ? `${s}.ts` : s, c) });
const L = await import("../lib/shop/book.ts"), { TEMPLATES } = await import("../lib/shop/templates.ts"), { quote, SIZES } = await import("../lib/shop/pricing.ts"), { SAMPLES } = await import("../lib/shop/samples.ts");
for (const t of TEMPLATES) {
  const made = L.pour(L.newBook(t.key, { a: "A", b: "B" }), SAMPLES), pages = L.printed(made);
  assert.equal(pages.length % (t.product === "magazine" ? 4 : 2), 0, `${t.key}: page count fits the binding`);
  pages.forEach((p, i) => assert.equal(p.side, i % 2 ? "L" : "R", `${t.key}: page ${i + 1} is on the correct side`));
  pages.forEach((p, i) => { if (p.page.role === "words") assert.equal(pages[i + 1].page.role, "picture", `${t.key}: words face a picture`); });
  for (const w of t.words) for (const p of t.pictures) assert.ok(L.relayout(L.relayout(made, 0, "words", w.key), 0, "picture", p.key));
  const clean = L.sanitize(JSON.parse(JSON.stringify(made)));
  assert.equal(L.pageCount(clean), pages.length);
  assert.deepEqual(quote(clean), quote(made));
}
const book = L.newBook("our-story", {}, 12);
for (const n of [8, 12, 15, 20, 30]) { const b = L.newBook("our-story", {}, n), p = L.printed(b); assert.ok(p.length >= 32 && p.length % 2 === 0, `${n} pictures make a book with a spine`); assert.ok(!L.backToBack(b)); }
assert.equal(quote(book, 1).shipping, 499); assert.equal(quote(book, 2, 2).shipping, 0);
assert.ok(!L.backToBack(book) && L.backToBack({ ...book, spreads: book.spreads.map((s, i) => ({ ...s, swap: i === 1 })) }), "warns when two drawings share a sheet");
assert.ok(L.problems(book).some((p) => p.stops), "an empty book can't be ordered");
assert.throws(() => L.sanitize({ v: 2, spreads: Array(500).fill({}) }));
assert.equal(quote(book, -5).copies, 1); assert.equal(quote(book, 999).copies, 10);
// Every book the server accepts has a price: no size above the largest tier is charged as the largest tier.
for (const t of TEMPLATES) {
  const top = SIZES[t.product].at(-1).upTo, base = L.newBook(t.key, { a: "A", b: "B" });
  for (let n = 1; n <= L.MAX_SPREADS; n++) {
    const b = L.sanitize(JSON.parse(JSON.stringify({ ...base, spreads: Array.from({ length: n }, (_, i) => base.spreads[i] ?? L.makeSpread(t.key, i)) })));
    const size = t.product === "magazine" ? L.pageCount(b) : b.spreads.length;
    if (size > top) assert.throws(() => quote(b), `${t.key}: ${size} ${t.product === "magazine" ? "pages" : "pictures"} has no price`);
    else assert.ok(Number.isSafeInteger(quote(b).total), `${t.key}: ${size} is priced`);
  }
}
for (const c of [NaN, Infinity, -Infinity, 2.7]) { const q = quote(book, c, NaN); assert.ok(Number.isSafeInteger(q.total) && q.copies >= 1 && q.copies <= 10 && q.homes >= 1, `copies ${c} gives a whole price`); }
console.log(`Shop checks passed: ${TEMPLATES.length} templates, page order, layouts, prices and input checks.`);
