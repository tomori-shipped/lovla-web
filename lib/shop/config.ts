type PreviewWindow = { __LOVLA_PREVIEW__?: { base: string } };
const w = () => (typeof window === "undefined" ? undefined : (window as unknown as PreviewWindow).__LOVLA_PREVIEW__);
/** The shareable preview runs with no server behind it: nothing uploads, charges or prints. */
export const isPreview = () => !!w();
export const asset = (path: string) => (w() ? w()!.base + path.replace(/^\//, "") : path);
/** The shop's own service. It lives beside the Lovla app's database and holds every key, so the website needs none. */
export const SERVICE = process.env.NEXT_PUBLIC_SHOP_SERVICE ?? "https://bxpujcvevyvirftdlxwl.supabase.co/functions/v1/print-shop";
export async function call<T>(path: string, body?: unknown, headers: Record<string, string> = {}): Promise<T> {
  const r = await fetch(SERVICE + path, { method: body === undefined ? "GET" : "POST", headers: { ...(body === undefined ? {} : { "content-type": "application/json" }), ...headers }, body: body === undefined ? undefined : JSON.stringify(body) });
  const j = (await r.json().catch(() => ({}))) as { error?: string };
  if (!r.ok) throw new Error(j.error ?? "Something went wrong on our side. Please try again.");
  return j as T;
}
