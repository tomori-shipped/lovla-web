import { after } from "next/server";
import { buildPdfs } from "@/lib/shop/server/print";
import { collect, type Ticket } from "@/lib/shop/server/hand-off";
import { SERVICE } from "@/lib/shop/config";
import type { Book } from "@/lib/shop/types";

export const runtime = "nodejs";
export const maxDuration = 300;
type Job = { book: Book; size: { w: number; h: number }; photos: Record<string, string>; art: Record<string, string | undefined>; interior: string; cover: string };
const get = async (url?: string) => { if (!url) return undefined; const r = await fetch(url); return r.ok ? Buffer.from(await r.arrayBuffer()) : undefined; };

/** Draws the two print files for an approved order and puts them in private storage. */
export async function POST(req: Request) {
  const t = (await req.json().catch(() => ({}))) as Ticket, job = await collect<Job>("files", t);
  if (!job) return Response.json({ error: "no" }, { status: 401 });
  after(async () => {
    let error: string | undefined;
    try {
      const pdf = await buildPdfs(job.book, { photo: (id) => get(job.photos[id]), art: (k) => get(job.art[k]) }, job.size);
      for (const [url, file] of [[job.interior, pdf.interior], [job.cover, pdf.cover]] as const) {
        const r = await fetch(url, { method: "PUT", headers: { "content-type": "application/pdf", "x-upsert": "true" }, body: new Uint8Array(file) });
        if (!r.ok) throw new Error(`Saving a print file failed: ${r.status} ${(await r.text()).slice(0, 200)}`);
      }
    } catch (e) { console.error("[shop] print files", e); error = String((e as Error).message ?? e).slice(0, 400); }
    await fetch(`${SERVICE}/files/done`, { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ id: t.id, token: t.token, error }) });
  });
  return Response.json({ ok: true }, { status: 202 });
}
