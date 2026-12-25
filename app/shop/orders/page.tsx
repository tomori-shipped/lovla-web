import type { Metadata } from "next";
import LiveDesk from "@/components/shop/LiveDesk";
export const metadata: Metadata = { title: "Orders", robots: { index: false, follow: false } };
export default function Page() { return <LiveDesk />; }
