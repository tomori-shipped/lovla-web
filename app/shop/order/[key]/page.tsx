import type { Metadata } from "next";
import LiveOrder from "@/components/shop/LiveOrder";
export const metadata: Metadata = { title: "Your order", robots: { index: false, follow: false }, referrer: "no-referrer" };
export default async function Page({ params }: { params: Promise<{ key: string }> }) { return <LiveOrder token={(await params).key} />; }
