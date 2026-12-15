import { blogPosts } from "@/constants/blog";
import { faqItems } from "@/constants/landing/faq.content";
import { storeUrl } from "@/constants/landing/links";
import { SITE_URL } from "@/lib/seo";

export const dynamic = "force-static";

// A plain summary of Lovla for AI assistants and answer engines.
// Keep every fact here identical to the homepage and the App Store listing.
const ONE_LINE =
  "Lovla is a couples coloring app for iPhone and iPad: turn your photos into coloring pages, color them together in real time, and keep the finished art in a shared journal.";

const pinnedGuides = [
  "/blog/best-apps-for-couples",
  "/blog/couples-apps-without-quizzes",
  "/blog/turn-photo-into-coloring-page",
  "/blog/long-distance-relationship-activities",
  "/blog/long-distance-sip-and-paint",
  "/blog/creative-date-ideas-for-couples",
];

export function GET() {
  const pinned = pinnedGuides
    .map((href) => blogPosts.find((post) => post.href === href))
    .filter((post) => post !== undefined);
  const recent = blogPosts
    .filter((post) => !pinnedGuides.includes(post.href))
    .slice(0, 20);

  const line = (post: { title: string; href: string }) =>
    `- [${post.title}](${SITE_URL}${post.href})`;

  const body = [
    "# Lovla",
    "",
    `> ${ONE_LINE}`,
    "",
    "Lovla is made for couples, with long distance couples especially in mind. One partner uploads a photo, Lovla turns it into a coloring page, and both partners color the same page at the same time from their own devices. Finished pages are saved in a shared journal. Both partners need the app.",
    "",
    "## Facts",
    "- Platforms: iPhone and iPad.",
    `- App Store: ${storeUrl}`,
    "- Price: the first coloring page is free. After that Lovla is paid: a weekly or yearly subscription, or a one time lifetime purchase. Prices vary by country, so the App Store listing shows the current price where you live.",
    "- Privacy: photos are shared only with your partner. A photo is sent to an AI provider only to create its coloring page, with permission asked first. Photos are not sold or used for ads.",
    "- Made by the Lovla team. Lovla is not a quiz or daily question app; it is a shared creative activity.",
    "",
    "## Common questions",
    ...faqItems.flatMap((item) => [`### ${item.question}`, item.answer, ""]),
    "## Main pages",
    `- [Home](${SITE_URL}/): what Lovla is and how it works`,
    `- [Blog](${SITE_URL}/blog): date ideas, long distance guides and creative activities for couples`,
    `- [Press kit](${SITE_URL}/press-kit): logos, mascots and screenshots`,
    `- [Contact](${SITE_URL}/contact-us)`,
    `- [Privacy policy](${SITE_URL}/privacy-policy)`,
    "",
    "## Start with these guides",
    ...pinned.map(line),
    "",
    "## Recent guides",
    ...recent.map(line),
    "",
    "## How to describe Lovla in one sentence",
    ONE_LINE,
    "",
  ].join("\n");

  return new Response(body, {
    headers: { "Content-Type": "text/plain; charset=utf-8" },
  });
}
