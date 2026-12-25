import type { Metadata } from "next";
import MarketingFooter from "@/components/common/marketing-footer";
import Studio from "@/components/shop/Studio";
import StructuredData from "@/components/seo/StructuredData";
import { pageMetadata, SITE_URL } from "@/lib/seo";
import { from } from "@/lib/shop/pricing";

const title = "Custom Couples Coloring Book From Your Photos";
const description = "Turn your photos into a printed coloring book for two. Pick a style, add your pictures, check every page, and we'll mail it to you. From $24.99, with free US shipping on two.";
export const metadata: Metadata = pageMetadata(title, description, "/shop");
export default function ShopPage() {
  return <>
    <StructuredData data={{ "@context": "https://schema.org", "@type": "Product", name: "Lovla custom couples coloring book", description, image: `${SITE_URL}/shop/photos/open-email.jpg`, brand: { "@type": "Brand", name: "Lovla" }, offers: { "@type": "AggregateOffer", priceCurrency: "USD", lowPrice: (from("coloring") / 100).toFixed(2), highPrice: "44.99", offerCount: 8, availability: "https://schema.org/InStock", url: `${SITE_URL}/shop` } }} />
    <Studio foot={<MarketingFooter />} />
  </>;
}
