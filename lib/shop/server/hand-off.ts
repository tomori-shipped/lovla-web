import "server-only";
import { SERVICE } from "../config";

export type Ticket = { id: string; token: string };
/** Work arrives as an id and a signature. We ask the shop's own service what to do, so a stranger's request gets nowhere. */
export async function collect<T>(path: string, t: Ticket): Promise<T | undefined> {
  if (!/^[0-9a-f-]{36}$/.test(String(t?.id)) || !/^[0-9a-f]{40}$/.test(String(t?.token))) return undefined;
  const r = await fetch(`${SERVICE}/${path}`, { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ id: t.id, token: t.token }), cache: "no-store" });
  return r.ok ? ((await r.json()) as T) : undefined;
}
