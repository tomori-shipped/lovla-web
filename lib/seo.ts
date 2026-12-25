import type { Metadata } from "next";

export const SITE_URL = "https://www.lovla.app";
export const SITE_TITLE =
  "Lovla | Couples Coloring App & Shared Memory Journal";
export const SITE_DESCRIPTION =
  "Turn photos into coloring pages, color together in real time, and save your art in a shared journal. Discover creative date nights with Lovla for iPhone and iPad.";
/** The card people see when a Lovla link is shared. The still shows first, and apps that play video show the moving one. */
export const socialImage = {
  url: `${SITE_URL}/og/lovla-og.jpg`,
  secureUrl: `${SITE_URL}/og/lovla-og.jpg`,
  width: 1200,
  height: 630,
  type: "image/jpeg",
  alt: "Color your love story. Lovla",
};
export const socialVideo = {
  url: `${SITE_URL}/og/lovla-og.mp4`,
  secureUrl: `${SITE_URL}/og/lovla-og.mp4`,
  width: 1200,
  height: 630,
  type: "video/mp4",
};
export const SHARE_TITLE = "Color your love story.";
export const SHARE_DESCRIPTION =
  "Turn your photos into coloring pages and color them together, wherever you both are.";

export function pageMetadata(
  title: string,
  description: string,
  path: string,
): Metadata {
  const fullTitle = `${title} | Lovla`;
  return {
    title: { absolute: fullTitle },
    description,
    alternates: { canonical: `${SITE_URL}${path}` },
    openGraph: {
      title: fullTitle,
      description,
      url: `${SITE_URL}${path}`,
      siteName: "Lovla",
      locale: "en_US",
      type: "website",
      images: [socialImage],
      videos: [socialVideo],
    },
    twitter: {
      card: "summary_large_image",
      title: fullTitle,
      description,
      images: [socialImage],
    },
  };
}
