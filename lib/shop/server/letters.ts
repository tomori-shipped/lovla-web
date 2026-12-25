import "server-only";
import { SITE_URL } from "../../seo";

export type Letter = { id: string; kind: string; to: string; stop?: string; data: Partial<{ ref: string; title: string; a: string; b: string; product: "coloring" | "magazine"; copies: number; pictures: number; pages: number; total: string; link: string; track: string; city: string; subject: string; lines: string[] }> };
type Part = { subject: string; peek: string; title: string; lines: string[]; button?: [string, string]; photo?: "open" | "pair" | "macro"; facts?: boolean; step?: 0 | 1 | 2 | 3; after?: string };

const esc = (s: unknown) => String(s ?? "").replace(/[&<>"']/g, (c) => `&#${c.charCodeAt(0)};`);
const SHOP = `${SITE_URL}/shop`;

function write({ kind, data: d }: Letter): Part {
  const book = d.product === "magazine" ? "magazine" : "book", link = d.link ?? SHOP, mag = d.product === "magazine";
  switch (kind) {
    case "placed": return {
      subject: "We've got your order", peek: mag ? "One last look and it goes to print." : "We're drawing your pictures now.", photo: "open", step: 0, facts: true,
      title: `${d.a} & ${d.b},\nit's happening.`,
      lines: mag ? [`Thank you. Flip through your ${book} one last time, then tell us it's ready to print.`] : ["Thank you. We're turning your photos into coloring pages right now. It usually takes a few minutes, and we'll email you when they're ready to check.", "Nothing prints until you say so."],
      button: [mag ? "Check my magazine" : "Watch them being drawn", link],
    };
    case "ready": return { subject: "Your pages are ready to check", peek: "Take a look before we print.", photo: "macro", step: 1, title: "Your pages\nare ready.", lines: [`Have a look at each picture. If one isn't right, we'll draw it again for free, up to twice.`, `When you're happy, approve them and we'll print your ${book}.`], button: ["Check my pages", link] };
    case "redrawn": return { subject: "Your new picture is ready", peek: "We drew it again.", step: 1, title: "Drawn again.\nBetter?", lines: ["The picture you sent back is ready for another look."], button: ["See the new one", link] };
    case "waiting": return { subject: `${d.a} & ${d.b} are waiting to be printed`, peek: "One tap and it goes to print.", photo: "pair", step: 1, title: "One look,\nthen we print.", lines: [`Your pages are drawn and ready. We're just waiting for your OK before we print your ${book}.`], button: ["Check my pages", link] };
    case "approved": return { subject: `Your ${book} is going to print`, peek: "Thanks for checking.", step: 2, title: "Approved.\nOff it goes.", lines: [`Thank you for checking every page. We're getting your ${book} ready for the printer, and we'll tell you when it ships.`], button: [`See my ${book}`, link] };
    case "printing": return { subject: `Your ${book} is being printed`, peek: "Printing takes 3 to 5 business days.", photo: "pair", step: 2, title: "Ink, meet paper.", lines: ["It's at the printer now. Printing takes 3 to 5 business days, then it goes in the mail.", "We'll send the tracking link when it leaves."], button: [`See my ${book}`, link] };
    case "shipped": return { subject: `Your ${book} is on its way`, peek: d.track ? "Here's your tracking link." : "It just left the printer.", photo: "pair", step: 3, title: "On its way\nto you.", lines: [`${d.copies && d.copies > 1 ? "Your books have" : `Your ${book} has`} left the printer.`, mag ? "Clear a little space on the coffee table." : "Clear a little space on the table and find the good pencils."], button: d.track ? ["Track it", d.track] : ["See my order", link] };
    case "cart": return { subject: "Your book is saved", peek: "Pick up where you left off.", photo: "open", title: "You two look good\non paper.", lines: [`Your ${book} for ${d.a} and ${d.b} is saved exactly how you left it. It takes about a minute to finish.`, "Ordering two? Shipping is free."], button: [`Finish my ${book}`, link] };
    case "howwasit": return { subject: `How did ${d.a} and ${d.b} turn out?`, peek: "We'd love to see it.", photo: "macro", title: "Colored in yet?", lines: [`We hope your ${book} is already full of terrible shading and good memories.`, "If you have a minute, reply with a photo of your favorite page. If anything arrived less than perfect, reply and tell us that too. We'll fix it."], button: ["Order another copy", link] };
    case "again": return { subject: "What happened since your last book?", peek: "New photos, new pages.", photo: "pair", title: "There's a\nvolume two in you.", lines: ["Two months of new photos is plenty for a second book. Anniversaries, birthdays, that weekend you still talk about.", "Two books always ship free."], button: ["Start a new book", SHOP] };
    default: return { subject: d.subject ?? "Lovla shop", peek: "", title: d.subject ?? "Lovla shop", lines: d.lines ?? [], button: ["Open your orders", link] };
  }
}
const STEPS = ["Drawing", "You check", "Printing", "On its way"];

export function compose(l: Letter) {
  const p = write(l), d = l.data, F = "-apple-system,BlinkMacSystemFont,'Segoe UI',Inter,Helvetica,Arial,sans-serif", ink = "#1d1020", soft = "#6e6273", plum = "#4b164c";
  const row = (k: string, v: unknown) => `<tr><td style="padding:9px 0;border-top:1px solid #ebe6ec;color:${soft};font-size:15px">${esc(k)}</td><td align="right" style="padding:9px 0;border-top:1px solid #ebe6ec;font-size:15px;color:${ink}">${esc(v)}</td></tr>`;
  const steps = p.step === undefined ? "" : `<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="margin:34px 0 0"><tr>${STEPS.map((s, i) => `<td width="25%" style="padding:10px 6px 0 0;border-top:3px solid ${i <= p.step! ? plum : "#e6dfe7"};font-size:13px;color:${i === p.step ? plum : soft};font-weight:${i === p.step ? 600 : 400}">${s}</td>`).join("")}</tr></table>`;
  const facts = p.facts ? `<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="margin:34px 0 0;border-bottom:1px solid #ebe6ec">${row("Order", d.ref)}${row(d.product === "magazine" ? "Magazine" : "Coloring book", `${d.product === "magazine" ? "" : `${d.pictures} pictures, `}${d.pages} pages`)}${row("Copies", d.copies)}${d.city ? row("Going to", d.city) : ""}${row("Total", d.total)}</table>` : "";
  const html = `<!doctype html><html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width"><meta name="color-scheme" content="light"><title>${esc(p.subject)}</title></head><body style="margin:0;background:#f5f5f7;-webkit-text-size-adjust:100%"><div style="display:none;max-height:0;overflow:hidden">${esc(p.peek)}</div>
<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="background:#f5f5f7"><tr><td align="center" style="padding:28px 12px 44px">
<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="max-width:580px;font-family:${F};color:${ink}">
<tr><td style="padding:4px 6px 22px"><a href="${SITE_URL}"><img src="${SITE_URL}/press-kit/brand/lovla-wordmark-plum.png" alt="Lovla" height="24" style="display:block;border:0;height:24px;width:auto"></a></td></tr>
<tr><td style="background:#ffffff;border-radius:22px;overflow:hidden">
${p.photo ? `<img src="${SITE_URL}/shop/photos/${p.photo}-email.jpg" alt="" width="580" style="display:block;width:100%;height:auto;border:0;border-radius:22px 22px 0 0">` : ""}
<table role="presentation" width="100%" cellpadding="0" cellspacing="0"><tr><td style="padding:38px 36px 40px">
<h1 style="margin:0 0 16px;font-size:36px;line-height:1.08;letter-spacing:-0.03em;font-weight:600;color:${plum}">${esc(p.title).replace(/\n/g, "<br>")}</h1>
${p.lines.map((x) => `<p style="margin:0 0 14px;font-size:17px;line-height:1.5;color:${ink}">${esc(x)}</p>`).join("")}
${p.button ? `<p style="margin:26px 0 0"><a href="${esc(p.button[1])}" style="display:inline-block;background:${plum};color:#ffffff;text-decoration:none;font-weight:600;font-size:16px;padding:14px 26px;border-radius:99px">${esc(p.button[0])}</a></p>` : ""}
${steps}${facts}
</td></tr></table></td></tr>
<tr><td style="padding:24px 8px 0;font-size:13px;line-height:1.6;color:${soft}">${l.kind === "owner" ? "You're getting this because you run the Lovla shop." : `${d.ref && !p.facts ? `Order ${esc(d.ref)}. ` : ""}Questions? Just reply to this email.`}${l.stop ? ` You're getting this because you made a book with us. <a href="${esc(l.stop)}" style="color:${soft}">Unsubscribe</a>` : ""}<br>Lovla by Benekan Technologies LLC, 260 Springhill Drive, Roselle, IL 60172</td></tr>
</table></td></tr></table></body></html>`;
  const text = [p.title.replace(/\n/g, " "), ...p.lines, p.button ? `${p.button[0]}: ${p.button[1]}` : "", p.facts ? `Order ${d.ref}, ${d.total}` : "", l.stop ? `Unsubscribe: ${l.stop}` : "", "Lovla by Benekan Technologies LLC, 260 Springhill Drive, Roselle, IL 60172"].filter(Boolean).join("\n\n");
  return { subject: p.subject, html, text };
}
