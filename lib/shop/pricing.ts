import type { Book } from "./types";
import { pageCount } from "./book";

/** What customers pay, in cents. The server reads the same table, so a browser can't change a price. */
export const SHIPPING = 499;
/** Two or more books ship free, to one address or two. */
export const FREE_FROM = 2;
/** Business days from approval to doorstep, by US Mail. */
export const DELIVERY = { min: 13, max: 17 };
export const SIZES = {
  coloring: [
    { upTo: 12, price: 2499, extra: 1799 },
    { upTo: 20, price: 3499, extra: 1999 },
    { upTo: 30, price: 4499, extra: 2299 },
  ],
  magazine: [
    { upTo: 20, price: 2499, extra: 1799 },
    { upTo: 28, price: 2999, extra: 2099 },
    { upTo: 48, price: 3499, extra: 2399 },
  ],
};
export type Quote = { book: number; extra: number; copies: number; shipping: number; total: number; pages: number; homes: number };
export function quote(book: Book, copies = 1, homes = 1): Quote {
  const pages = pageCount(book);
  const table = SIZES[book.product];
  const size = book.product === "magazine" ? pages : book.spreads.length;
  const tier = table.find((t) => size <= t.upTo);
  // A book longer than the largest size has no price. Refuse it rather than charge the largest size.
  if (!tier) throw new Error(`This ${book.product === "magazine" ? "magazine" : "book"} is too long to print.`);
  const whole = (v: number) => (Number.isFinite(v) ? Math.floor(v) : 1);
  const n = Math.min(10, Math.max(1, whole(copies))), h = Math.min(n, Math.max(1, whole(homes)));
  const extra = tier.extra * (n - 1), shipping = n >= FREE_FROM ? 0 : SHIPPING;
  return { book: tier.price, extra, copies: n, shipping, homes: h, pages, total: tier.price + extra + shipping };
}
export const from = (product: Book["product"]) => SIZES[product][0].price;
export const money = (cents: number) => new Intl.NumberFormat("en-US", { style: "currency", currency: "USD" }).format(cents / 100);
/** The dates a book ordered today should land between, skipping weekends. */
export function arrives(now = new Date()) {
  const add = (n: number) => { const d = new Date(now); while (n > 0) { d.setDate(d.getDate() + 1); if (d.getDay() % 6) n--; } return d; };
  const say = (d: Date) => d.toLocaleDateString("en-US", { month: "short", day: "numeric" });
  return `${say(add(DELIVERY.min))} to ${say(add(DELIVERY.max))}`;
}
