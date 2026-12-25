import { getResend } from "@/lib/mail";
import { collect, type Ticket } from "@/lib/shop/server/hand-off";
import { compose, type Letter } from "@/lib/shop/server/letters";

export const runtime = "nodejs";
/** Sends one email from the shop's outbox. */
export async function POST(req: Request) {
  const letter = await collect<Letter>("mail", (await req.json().catch(() => ({}))) as Ticket);
  if (!letter) return Response.json({ error: "no" }, { status: 401 });
  const m = compose(letter);
  const { error } = await getResend().emails.send(
    { from: `Lovla <${process.env.FROM_EMAIL || "onboarding@resend.dev"}>`, replyTo: "info@benekan.com", to: letter.to, subject: m.subject, html: m.html, text: m.text, headers: letter.stop ? { "List-Unsubscribe": `<${letter.stop.split("#")[0]}>, <mailto:info@benekan.com?subject=Unsubscribe>` } : undefined },
    { idempotencyKey: `shop-${letter.id}` },
  );
  if (error) { console.error("[shop] email", letter.kind, error); return Response.json({ error: error.message }, { status: 502 }); }
  return Response.json({ ok: true });
}
