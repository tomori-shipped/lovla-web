import type { Book } from "./types";
export type OrderStatus = "awaiting_payment" | "drawing" | "review" | "approved" | "printing" | "shipped" | "delivered" | "canceled" | "refunded";
export type Proof = {
  key: string; pageId: string; layerId: string; photoId: string; label: string;
  status: "waiting" | "drawing" | "ready" | "approved" | "failed" | "offline"; url?: string; tries: number;
};
export type OrderView = { token: string; number: string; status: OrderStatus; book: Book; proofs: Proof[]; copies: number; homes: number; total: number; email: string; tracking: string[] };
export type Address = { name: string; line1: string; line2: string; city: string; state: string; zip: string; phone: string };
export const REDOS = 2;
export const STYLES = [{ key: "normal", label: "Same style" }, { key: "manga", label: "Manga" }, { key: "caricature", label: "Caricature" }] as const;
