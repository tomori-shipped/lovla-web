"use client";
import { useCallback, useEffect, useState } from "react";
import { call } from "@/lib/shop/config";
import Desk, { type DeskDo, type DeskOrder } from "./Desk";
/** Opened from the private link in the owner's emails. This browser remembers it. */
export default function LiveDesk() {
  const [data, setData] = useState<{ auto: boolean; orders: DeskOrder[] }>(), [note, setNote] = useState<string>("Opening your orders…");
  const key = () => { const k = window.location.hash.slice(1); try { if (k) localStorage.setItem("lovla-desk", k); return k || localStorage.getItem("lovla-desk") || ""; } catch { return k; } };
  const load = useCallback(async (say?: string) => { try { const d = await call<{ auto: boolean; orders: DeskOrder[] }>("/desk", undefined, { "x-desk": key() }); setData(d); setNote(say ?? (d.orders.length ? "" : "No orders yet. They show up here the moment someone pays.")); } catch (e) { setNote((e as Error).message); } }, []);
  useEffect(() => { const t = setTimeout(() => void load()); return () => clearTimeout(t); }, [load]);
  const act = async (d: DeskDo) => { try { await load((await call<{ note: string }>("/desk", d, { "x-desk": key() })).note); } catch (e) { setNote((e as Error).message); } };
  return <Desk orders={data?.orders ?? []} auto={data?.auto} note={note || undefined} onDo={(d) => void act(d)} />;
}
