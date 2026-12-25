import type { Metadata } from "next";
import Unsubscribe from "@/components/shop/Unsubscribe";
export const metadata: Metadata = { title: "Unsubscribe", robots: { index: false, follow: false }, referrer: "no-referrer" };
export default function Page() { return <Unsubscribe />; }
