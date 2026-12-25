import { uid } from "./types";
import type { Layer, LinesLayer, Page, PageRole, PhotoLayer, PhotoView, Product, ShapeLayer, SwatchLayer, TextLayer, Theme } from "./types";

type Rest<T> = Partial<Omit<T, "id" | "kind" | "x" | "y" | "w" | "h">>;
const at = (x: number, y: number, w: number, h: number) => ({ id: uid(), x, y, w, h });
export const T = (text: string, x: number, y: number, w: number, h: number, o: Rest<TextLayer> = {}): TextLayer => ({ ...at(x, y, w, h), kind: "text", text, font: "serif", size: 14, ...o });
export const P = (x: number, y: number, w: number, h: number, view: PhotoView, o: Rest<PhotoLayer> = {}): PhotoLayer => ({ ...at(x, y, w, h), kind: "photo", view, zoom: 1, cx: 0.5, cy: 0.38, ...o });
export const S = (shape: ShapeLayer["shape"], x: number, y: number, w: number, h: number, o: Rest<ShapeLayer> = {}): ShapeLayer => ({ ...at(x, y, w, h), kind: "shape", shape, lock: true, ...o });
export const R = (x: number, y: number, w: number, h: number, gap = 0.42, o: Rest<LinesLayer> = {}): LinesLayer => ({ ...at(x, y, w, h), kind: "lines", gap, unless: "note", lock: true, ...o });
const W = (x: number, y: number, w: number, h: number, o: Rest<SwatchLayer> = {}): SwatchLayer => ({ ...at(x, y, w, h), kind: "swatches", lock: true, ...o });
export const page = (role: PageRole, design: string, paper: string, layers: Layer[]): Page => ({ id: uid(), role, design, paper, layers });

export type Entry = { title: string; ask: string; body?: string; items?: [string, string][] };
export type Design = { key: string; label: string; make: (e: Entry, i: number) => Page };
export type Template = {
  key: string; name: string; product: Product; line: string; occasion: string[];
  themes: Theme[]; entries: Entry[];
  cover: () => Page; first: () => Page; last: () => Page; back: () => Page;
  words: Design[]; pictures: Design[];
};
const e = (title: string, ask: string): Entry => ({ title, ask });

/* ---------- pages every coloring book shares ---------- */
const art = (key: string, label: string, make: () => Layer[]): Design => ({ key, label, make: () => page("picture", key, "#ffffff", make()) });
export const ART: Design[] = [
  art("full", "One big picture", () => [P(1.1, 0.62, 6.5, 9.75, "art")]),
  art("framed", "Inked border", () => [P(1.35, 0.98, 6, 9, "art", { frame: "line" })]),
  art("captioned", "With a caption", () => [P(1.35, 0.62, 6, 9, "art"), T("{date}", 1.35, 9.8, 6, 0.4, { font: "scribble", size: 20, align: "center", role: "caption" })]),
  art("pair", "Two pictures", () => [P(1.1, 0.7, 3.7, 5.55, "art"), P(3.9, 4.75, 3.7, 5.55, "art", { frame: "line" })]),
];
const testPage = (paper = "#ffffff") => page("plain", "test", paper, [
  T("Try your colors here", 0.9, 0.7, 6.6, 0.9, { size: 52, lead: 1 }),
  T("Paper changes how a color looks. Test it before it goes on someone's face.", 0.9, 1.6, 5.6, 0.7, { font: "sans", size: 11 }),
  ...Array.from({ length: 6 }, (_, i) => W(0.9, 2.75 + i * 1.18, 6.3, 0.95, { empty: true, n: 6 })),
]);
const backPage = (paper = "accent", ink = "paper") => () => page("back", "back", paper, [
  T("Every picture in here really happened.", 1.5, 4.6, 5.5, 1.4, { size: 26, align: "center", color: ink }),
  T("Made with Lovla\nlovla.app", 2.5, 9.6, 3.5, 0.6, { font: "sans", size: 9.5, align: "center", color: ink, lead: 1.5 }),
]);

/* ---------- 1. Our story ---------- */
const storyWords: Design[] = [
  { key: "story-a", label: "Photo at the foot", make: (x) => page("words", "story-a", "tint", [
    T("{date}", 0.8, 0.85, 6.4, 0.35, { font: "sans", size: 10.5, color: "accent", role: "date" }),
    T(x.title, 0.8, 1.15, 6.5, 2.15, { size: 84, lead: 0.92, valign: "bottom", role: "title" }),
    T(x.ask, 0.8, 3.45, 6.2, 0.6, { size: 19, italic: true, lead: 1.2, role: "ask" }),
    R(0.8, 3.95, 6.4, 3.05, 0.43), T("", 0.8, 4.1, 6.4, 3.1, { size: 26, lead: 1.3, role: "note" }),
    P(0.8, 7.55, 1.8, 2.5, "color"), W(3.0, 8.55, 4.0, 1.5),
  ]) },
  { key: "story-b", label: "Photo at the top", make: (x) => page("words", "story-b", "tint", [
    P(0.8, 0.85, 2.3, 3.1, "color"), W(3.5, 2.55, 3.7, 1.4),
    T("{date}", 3.5, 0.9, 3.7, 0.35, { font: "sans", size: 10.5, color: "accent", role: "date" }),
    T(x.title, 0.8, 4.2, 6.5, 1.85, { size: 76, lead: 0.92, valign: "bottom", role: "title" }),
    T(x.ask, 0.8, 6.2, 6.2, 0.6, { size: 19, italic: true, lead: 1.2, role: "ask" }),
    R(0.8, 6.8, 6.4, 3.0, 0.43), T("", 0.8, 6.9, 6.4, 3.2, { size: 26, lead: 1.3, role: "note" }),
  ]) },
];
const ourStory: Template = {
  key: "our-story", name: "Our story", product: "coloring", occasion: ["Anniversary", "Any day"],
  line: "From the first hello to right now, one memory at a time.",
  themes: [
    { name: "Plum", paper: "#ffffff", tint: "#f3e9f5", ink: "#34103a", accent: "#4b164c", pop: "#dd88cf" },
    { name: "Rose", paper: "#ffffff", tint: "#fde8ea", ink: "#4a1020", accent: "#a81f45", pop: "#f59aae" },
    { name: "Forest", paper: "#ffffff", tint: "#e6efe4", ink: "#12301f", accent: "#1d5a3a", pop: "#e9b44c" },
  ],
  entries: [
    e("The first hello", "Who spoke first, and what did they say?"), e("First impressions", "Be honest. What did you think?"),
    e("The first date", "Where you went, what you ordered, who was nervous."), e("The photo we nearly deleted", "Why are you glad you kept it?"),
    e("When I knew", "The exact moment, if there was one."), e("Meeting the family", "How did it go? How did it really go?"),
    e("Our place", "The table, the bench, the corner of the couch."), e("Our song", "Where were you when it became yours?"),
    e("The big trip", "Best part, worst part, and what got left behind."), e("The inside joke", "Explain it to someone who wasn't there. Good luck."),
    e("An ordinary Tuesday", "What does a normal day with you two look like?"), e("The hard part", "What got you through it?"),
    e("We laughed so hard", "What set it off?"), e("What you taught me", "Something small counts."),
    e("The argument we laugh about now", "What was it even about?"), e("What home smells like", "Coffee, laundry, somebody's cooking."),
    e("The good surprise", "Who planned it, and who nearly ruined it?"), e("That look", "You know the one. When do you get it?"),
    e("The bravest thing we did", "Would you do it again?"), e("The best meal", "Restaurant or kitchen floor, both count."),
    e("Something only we call it", "A nickname, a place, a word you made up."), e("The day it rained", "What did you do instead?"),
    e("Thank you for this", "One thing you never properly said thanks for."), e("What's next", "One plan. Write it down so it counts."),
  ],
  cover: () => page("cover", "story", "accent", [
    P(0, 0, 8.5, 7.35, "split", { bleed: true, cy: 0.2 }),
    T("The story of\n{A} & {B}", 0.7, 7.75, 7.1, 2.2, { size: 56, lead: 1.0, color: "paper", role: "title" }),
    T("Color it in together", 0.7, 10.05, 5, 0.4, { font: "sans", size: 12, color: "pop", role: "subtitle" }),
  ]),
  first: () => page("plain", "title", "paper", [
    T("This book belongs to", 1.2, 3.4, 6.1, 0.5, { size: 20, italic: true, align: "center" }),
    T("{A} & {B}", 1.0, 3.95, 6.5, 1.3, { size: 58, align: "center", role: "names" }),
    T("Together since {since}", 1.2, 5.35, 6.1, 0.4, { font: "sans", size: 12, align: "center", color: "accent", role: "since" }),
    T("Words on the left. Pictures on the right.\nPass it back and forth until every page is full.", 1.7, 8.9, 5.1, 0.9, { size: 15, align: "center", lead: 1.4, role: "how" }),
  ]),
  last: () => testPage(), back: backPage(), words: storyWords, pictures: ART,
};

/* ---------- 2. Miles between us ---------- */
const milesWords: Design[] = [
  { key: "postcard", label: "Postcard", make: (x) => page("words", "postcard", "tint", [
    S("rect", 0.6, 0.85, 6.8, 4.55, { fill: "paper" }), S("airmail", 0.6, 0.85, 6.8, 4.55),
    P(5.1, 1.35, 1.75, 2.25, "color", { frame: "stamp" }),
    S("postmark", 3.35, 1.45, 2.5, 1.15, { stroke: "ink", text: "WITH LOVE|{date}" }),
    T("To: {to}", 4.25, 3.85, 2.7, 0.35, { font: "type", size: 13, role: "to" }), S("rule", 4.25, 4.2, 2.6, 0, { stroke: "ink" }),
    T("From: {from}", 4.25, 4.35, 2.7, 0.35, { font: "type", size: 13, role: "from" }), S("rule", 4.25, 4.7, 2.6, 0, { stroke: "ink" }),
    T(x.title, 1.1, 2.7, 2.95, 2.3, { size: 42, lead: 0.96, role: "title", valign: "bottom" }),
    T(x.ask, 0.75, 5.85, 6.2, 0.7, { font: "type", size: 13, lead: 1.4, role: "ask" }),
    R(0.75, 6.5, 6.5, 3.5, 0.44), T("", 0.75, 6.62, 6.5, 3.6, { font: "type", size: 20, lead: 1.45, role: "note" }),
  ]) },
  { key: "airletter", label: "Air letter", make: (x) => page("words", "airletter", "paper", [
    S("airmail", 0, 0, 8.5, 11, { bleed: true }),
    T(x.title, 0.85, 0.85, 4.4, 2.4, { size: 72, lead: 0.92, valign: "bottom", role: "title" }), P(5.45, 0.85, 1.85, 2.4, "color", { frame: "stamp", r: 3 }),
    T(x.ask, 0.85, 3.45, 6.2, 0.7, { font: "type", size: 13, lead: 1.4, role: "ask" }),
    R(0.85, 4.15, 6.35, 5.3, 0.44), T("", 0.85, 4.27, 6.35, 5.3, { font: "type", size: 21, lead: 1.45, role: "note" }),
    T("From {from}, with love", 0.85, 9.75, 6.35, 0.4, { font: "scribble", size: 22, align: "right", role: "from" }),
  ]) },
];
const miles: Template = {
  key: "miles", name: "Miles between us", product: "coloring", occasion: ["Long distance"],
  line: "Postcards for two people in two places. Order a copy for each of you.",
  themes: [
    { name: "Airmail", paper: "#ffffff", tint: "#dce9f7", ink: "#14213d", accent: "#d62839", pop: "#1d5fa8" },
    { name: "Sunset", paper: "#ffffff", tint: "#ffe3d3", ink: "#3a1420", accent: "#e4572e", pop: "#7b2d6b" },
    { name: "Night flight", paper: "#ffffff", tint: "#dcd9f2", ink: "#1b1745", accent: "#4b3fa7", pop: "#e78ac3" },
  ],
  entries: [
    e("Good morning, good night", "It's morning for one of you. What do you send first?"), e("The first goodbye", "Where were you standing?"),
    e("Arrivals", "Who saw who first?"), e("The call that lasted till 3", "What did you even talk about?"),
    e("If you were here tonight", "Plan the evening, down to the snacks."), e("The hoodie", "Who has it now, and is it ever coming back?"),
    e("Same movie, two couches", "What did you watch, and who fell asleep?"), e("The package", "What was in it? What did you keep the box for?"),
    e("Days until I see you", "Write the number here. Cross it out tomorrow."), e("The same moon", "What does it look like from your window?"),
    e("The worst Wi-Fi moment", "Frozen on whose face?"), e("Dinner over video", "What was on each plate?"),
    e("The best airport hug", "Rate it. Defend your rating."), e("My side of the map", "Three things you'd show them first."),
    e("The voice note I kept", "What does it say?"), e("What distance taught us", "Nobody asked for the lesson. Still."),
    e("The last night of a visit", "How did you spend it?"), e("When we close the distance", "What's the very first thing you'll do?"),
    e("Packing list", "Everything you'd bring, including the silly things."), e("Our someday address", "Describe the kitchen."),
    e("Things I say to your photo", "Go on."), e("The time zone maths", "Who gets it wrong more often?"),
    e("Open me at the gate", "A note for the next goodbye."), e("See you soon", "Fill in the date. Underline it twice."),
  ],
  cover: () => page("cover", "miles", "paper", [
    S("airmail", 0, 0, 8.5, 11, { bleed: true }),
    P(4.35, 0.85, 3.2, 4.3, "split", { frame: "stamp", r: 2.5, cy: 0.25 }),
    S("postmark", 1.0, 1.35, 4.2, 1.95, { stroke: "ink", text: "WITH LOVE|EST {year}" }),
    T("Miles\nbetween\nus", 0.85, 4.75, 6.6, 3.9, { size: 98, lead: 0.92, role: "title" }),
    T("To: {B}", 0.95, 8.95, 4, 0.4, { font: "type", size: 17, role: "to" }), S("rule", 0.95, 9.36, 3.9, 0, { stroke: "ink" }),
    T("From: {A}", 0.95, 9.5, 4, 0.4, { font: "type", size: 17, role: "from" }), S("rule", 0.95, 9.91, 3.9, 0, { stroke: "ink" }),
  ]),
  first: () => page("plain", "title", "paper", [
    S("airmail", 0, 0, 8.5, 11, { bleed: true }),
    T("{A} is here:", 1.2, 2.2, 6.2, 0.5, { size: 26, role: "a" }), S("rule", 1.2, 3.3, 6.1, 0, { stroke: "ink" }),
    T("{B} is here:", 1.2, 3.8, 6.2, 0.5, { size: 26, role: "b" }), S("rule", 1.2, 4.9, 6.1, 0, { stroke: "ink" }),
    T("That's this many miles:", 1.2, 5.4, 6.2, 0.5, { size: 26 }), S("rule", 1.2, 6.5, 6.1, 0, { stroke: "ink" }),
    T("Two copies, two sets of pencils. Color the same page on the same night and compare.", 1.2, 8.4, 5.2, 1.1, { font: "type", size: 13, lead: 1.5, role: "how" }),
  ]),
  last: () => testPage(), back: backPage("pop"), words: milesWords, pictures: ART,
};

/* ---------- 3. A year of us ---------- */
const yearWords: Design[] = [
  { key: "big-word", label: "Big title", make: (x, i) => page("words", "big-word", i % 2 ? "tint" : "accent", [
    T(x.title, 0.7, 0.6, 6.8, 3.0, { font: "sturdy", size: 118, lead: 0.98, color: i % 2 ? "ink" : "paper", role: "title" }),
    P(4.75, 3.95, 2.5, 2.5, "color", { frame: "round" }),
    T(x.ask, 0.75, 4.2, 3.6, 1.7, { font: "sturdy", size: 18, lead: 1.3, color: i % 2 ? "ink" : "paper", role: "ask" }),
    R(0.75, 6.6, 6.5, 3.5, 0.46, { color: i % 2 ? "ink" : "paper" }),
    T("", 0.75, 6.72, 6.5, 3.5, { font: "sturdy", size: 24, lead: 1.4, color: i % 2 ? "ink" : "paper", role: "note" }),
  ]) },
  { key: "year-list", label: "Three highlights", make: (x) => page("words", "year-list", "paper", [
    T(x.title, 0.7, 0.6, 6.8, 2.05, { font: "sturdy", valign: "bottom", size: 104, lead: 0.98, color: "accent", role: "title" }),
    T(x.ask, 0.75, 2.75, 6.2, 0.7, { font: "sturdy", size: 17, role: "ask" }),
    ...["We went", "We ate", "We laughed about"].flatMap((q, k) => [T(q, 0.75, 3.9 + k * 1.75, 6.4, 0.4, { font: "sturdy", size: 15, color: "accent" }), R(0.75, 4.2 + k * 1.75, 6.5, 0.95, 0.46, { unless: undefined })]),
    W(0.75, 9.1, 4.2, 1.2),
  ]) },
];
const yearOf: Template = {
  key: "year", name: "A year of us", product: "coloring", occasion: ["Anniversary", "Any day"],
  line: "Twelve months, then the awards. Best meal, worst weather, most naps.",
  themes: [
    { name: "Sky and tomato", paper: "#ffffff", tint: "#cfe4fa", ink: "#122244", accent: "#e5402c", pop: "#f7c948" },
    { name: "Violet and lime", paper: "#ffffff", tint: "#e6f29a", ink: "#25123f", accent: "#6b2fb3", pop: "#ff8fb8" },
    { name: "Pink and pine", paper: "#ffffff", tint: "#ffd3e2", ink: "#0f2f28", accent: "#12614f", pop: "#ff6f91" },
  ],
  entries: [
    e("January", "How did the year start?"), e("February", "Flowers, chocolate, or forgot entirely?"), e("March", "What changed this month?"),
    e("April", "One thing that made you laugh."), e("May", "Who had the best idea?"), e("June", "Where did the long evenings go?"),
    e("July", "Hottest day, coldest drink."), e("August", "The trip, or the trip you meant to take."), e("September", "Back to normal. Was it?"),
    e("October", "Costumes, leaves, or both?"), e("November", "What were you thankful for?"), e("December", "How did it end?"),
    e("Best meal", "The winner, and who cooked it."), e("Worst weather", "Where were you, and who had the umbrella?"), e("Best text", "Copy it out, spelling and all."),
    e("Most naps", "Name and shame."), e("Best outfit", "Describe it like a red carpet reporter."), e("Biggest win", "How did you celebrate?"),
    e("Best nothing day", "What didn't you do?"), e("Next year", "Three things. Make one of them silly."),
    e("Best song", "Who overplayed it?"), e("Best photo", "It's on the right. Why this one?"), e("Best bad idea", "Would you do it again?"), e("Thank you", "For what, exactly?"),
  ],
  cover: () => page("cover", "year", "tint", [
    P(0, 0, 4.25, 3.9, "color", { bleed: true, cy: 0.15 }), P(4.25, 0, 4.25, 3.9, "art", { bleed: true, cy: 0.15 }),
    P(0, 3.9, 4.25, 3.1, "art", { bleed: true, cy: 0.15 }), P(4.25, 3.9, 4.25, 3.1, "color", { bleed: true, cy: 0.15 }),
    T("365", 0.35, 6.35, 7.8, 2.6, { font: "sturdy", size: 196, lead: 0.95, color: "accent", align: "center", role: "number" }),
    T("days of {A} & {B}", 0.6, 9.62, 7.3, 0.9, { font: "sturdy", size: 38, align: "center", role: "title" }),
  ]),
  first: () => page("plain", "title", "accent", [
    T("A year of\n{A} & {B}", 1.2, 0.9, 6.4, 3.4, { font: "sturdy", size: 66, lead: 1.0, color: "paper", role: "names" }),
    T("One spread for each month, then the awards. Color the picture, then write what the camera missed.", 1.2, 8.7, 4.9, 1.4, { font: "sturdy", size: 16, lead: 1.4, color: "paper", role: "how" }),
  ]),
  last: () => testPage(), back: backPage("accent"), words: yearWords, pictures: ART,
};

/* ---------- 4. Reasons ---------- */
const reasonWords: Design[] = [
  { key: "reason-big", label: "Big number", make: (x, i) => page("words", "reason-big", (["accent", "tint", "pop"] as const)[i % 3], [
    T("{n}", 0.55, 0.45, 6.9, 3.7, { font: "chunky", size: 250, lead: 0.98, color: i % 3 === 1 ? "accent" : "paper", role: "number" }),
    T(x.title, 0.75, 4.35, 6.5, 2.4, { font: "chunky", size: 58, lead: 1.08, valign: "bottom", color: i % 3 === 0 ? "paper" : "ink", role: "title" }),
    R(0.75, 6.9, 6.5, 3.2, 0.52, { color: i % 3 === 0 ? "paper" : "ink" }),
    T("", 0.75, 7.02, 6.5, 3.2, { font: "scribble", size: 42, lead: 1.1, color: i % 3 === 0 ? "paper" : "ink", role: "note" }),
  ]) },
  { key: "reason-photo", label: "Number and photo", make: (x) => page("words", "reason-photo", "paper", [
    S("check", 0, 0, 8.5, 1.5, { bleed: true, fill: "pop" }),
    T("{n}", 0.65, 1.9, 3.8, 3.1, { font: "chunky", size: 210, lead: 0.95, color: "accent", role: "number" }),
    P(4.75, 1.85, 2.5, 3.2, "color", { frame: "print", r: 4 }),
    T(x.title, 0.75, 5.35, 6.5, 1.5, { font: "chunky", size: 46, lead: 1.06, valign: "bottom", role: "title" }),
    R(0.75, 6.9, 6.5, 3.2, 0.52), T("", 0.75, 7.02, 6.5, 3.2, { font: "scribble", size: 42, lead: 1.1, role: "note" }),
  ]) },
];
const r = (t: string) => e(t, "");
const reasons: Template = {
  key: "reasons", name: "Reasons I love you", product: "coloring", occasion: ["Valentine's", "Birthday"],
  line: "Each page starts the sentence. You finish it in pen.",
  themes: [
    { name: "Bubblegum", paper: "#ffffff", tint: "#ffd9e6", ink: "#3b0a2a", accent: "#e8246c", pop: "#ffb020" },
    { name: "Blueberry", paper: "#ffffff", tint: "#d7e3ff", ink: "#10194a", accent: "#2b45d4", pop: "#ff8a5c" },
    { name: "Cherry", paper: "#ffffff", tint: "#fde2dd", ink: "#36070b", accent: "#b3101f", pop: "#f7a8c4" },
  ],
  entries: ["Your face when", "The way you say", "You always remember", "You never once", "The sound you make when", "How you talk to", "You make terrible", "You let me", "The first time you", "You can't walk past", "Nobody else would", "The way you look at", "You're better than me at", "You pretend not to", "When I'm sad you", "You still get excited about", "Your worst joke, which is", "The way you sleep", "You're the only person who", "You taught me to", "How you eat", "The thing you do with your hands when", "You said yes to", "Because you're", "You stayed when", "The song you ruin by", "You laugh before you finish", "You text me when", "One day we'll", "I'd choose you even if"].map((t) => r(t + "…")),
  cover: () => page("cover", "reasons", "accent", [
    T("{count}", 0.3, 0.25, 7.9, 4.0, { font: "chunky", size: 290, lead: 0.94, color: "pop", align: "center", role: "number" }),
    P(2.35, 3.55, 3.8, 3.8, "split", { frame: "round", cy: 0.15 }),
    T("reasons\nI love you", 0.5, 7.4, 7.5, 2.5, { font: "chunky", size: 68, lead: 1.0, color: "paper", align: "center", role: "title" }),
    T("{A} to {B}", 1, 10.0, 6.5, 0.5, { font: "scribble", size: 28, color: "paper", align: "center", role: "names" }),
  ]),
  first: () => page("plain", "title", "tint", [
    T("Dear {B},", 1.2, 1.2, 6.3, 1.0, { font: "chunky", size: 40, color: "accent", role: "names" }),
    T("I tried to write you one big love letter. It turned into this instead.\n\nYou color the pictures. I finished the sentences.", 1.2, 2.6, 5.8, 3.2, { font: "sturdy", size: 21, lead: 1.4, role: "how" }),
    T("{A}", 1.2, 8.6, 6, 1.2, { font: "hand", size: 48, role: "sign" }),
  ]),
  last: () => testPage(), back: backPage("pop", "ink"), words: reasonWords, pictures: ART,
};

/* ---------- 5. Date night ---------- */
const dateWords: Design[] = [
  { key: "ticket", label: "Ticket stub", make: (x, i) => page("words", "ticket", "accent", [
    S("ticket", 0.65, 0.8, 6.9, 5.6, { fill: i % 2 ? "pop" : "tint" }),
    T("Admit two", 1.05, 1.1, 3.6, 0.4, { font: "tall", size: 17, caps: true, track: 0.04, role: "admit" }),
    T("No. {n}", 5.1, 1.1, 2.05, 0.4, { font: "tall", size: 17, align: "right", role: "number" }),
    T(x.title, 1.05, 1.6, 3.95, 2.95, { font: "tall", size: 78, lead: 1.06, caps: true, role: "title", valign: "middle" }),
    P(5.2, 1.7, 1.95, 2.75, "color"),
    T("Date", 1.05, 4.98, 2, 0.25, { font: "sans", size: 9.5 }), T("{date}", 1.05, 5.22, 3.2, 0.35, { font: "type", size: 13, role: "date" }), S("rule", 1.05, 5.6, 2.9, 0, { stroke: "ink" }),
    T("Place", 4.3, 4.98, 2, 0.25, { font: "sans", size: 9.5 }), T("", 4.3, 5.22, 2.9, 0.35, { font: "type", size: 13, role: "place" }), S("rule", 4.3, 5.6, 2.85, 0, { stroke: "ink" }),
    S("barcode", 1.05, 5.8, 6.1, 0.35, { fill: "ink" }),
    T(x.ask, 0.8, 6.85, 6.5, 0.6, { font: "sturdy", size: 17, color: "paper", role: "ask" }),
    R(0.8, 7.35, 6.6, 1.85, 0.46, { color: "paper" }), T("", 0.8, 7.47, 6.6, 1.8, { font: "sturdy", size: 20, lead: 1.4, color: "paper", role: "note" }),
    T("Color in our rating", 0.8, 9.62, 2.6, 0.35, { font: "sans", size: 10.5, color: "paper" }), S("stars", 3.6, 9.4, 3.8, 0.75, { fill: "paper", stroke: "ink", sw: 0.02 }),
  ]) },
  { key: "receipt", label: "Receipt", make: (x) => page("words", "receipt", "pop", [
    S("rect", 1.35, 0.6, 5.3, 9.7, { fill: "paper" }),
    T("{A} & {B}", 1.7, 0.95, 4.6, 0.55, { font: "type", size: 20, bold: true, align: "center", role: "names" }), T("Table for two  ·  {date}", 1.7, 1.5, 4.6, 0.35, { font: "type", size: 11, align: "center", role: "date" }),
    S("rule", 1.7, 2.0, 4.6, 0, { stroke: "ink" }), T(x.title, 1.7, 2.15, 4.6, 1.3, { font: "type", bold: true, size: 27, lead: 1.1, role: "title" }), S("rule", 1.7, 3.55, 4.6, 0, { stroke: "ink" }),
    ...["What we ate", "Who paid", "Best line of the night", "Would go again"].flatMap((q, k) => [T(q, 1.7, 3.75 + k * 0.98, 4.6, 0.3, { font: "type", size: 11.5 }), S("rule", 1.7, 4.5 + k * 0.98, 4.6, 0, { stroke: "ink", sw: 0.007 })]),
    T("Total  priceless", 1.7, 7.75, 4.6, 0.4, { font: "type", bold: true, size: 15, align: "right", role: "total" }),
    S("stars", 1.9, 8.35, 4.2, 0.75, { fill: "paper", stroke: "ink", sw: 0.02 }), S("barcode", 2.1, 9.4, 3.8, 0.5, { fill: "ink" }),
  ]) },
];
const dateNight: Template = {
  key: "date-night", name: "Date night", product: "coloring", occasion: ["Any day", "Valentine's"],
  line: "Every date gets a ticket stub, a rating and a picture to color.",
  themes: [
    { name: "Late show", paper: "#ffffff", tint: "#ffd95a", ink: "#17152b", accent: "#2a2360", pop: "#ff8f70" },
    { name: "Diner", paper: "#ffffff", tint: "#bfe8df", ink: "#1b1a1a", accent: "#c02330", pop: "#ffd27a" },
    { name: "Karaoke", paper: "#ffffff", tint: "#d5ff6b", ink: "#1c0f2e", accent: "#6a1b9a", pop: "#ff9ecb" },
  ],
  entries: [
    e("The first one", "What were you both wearing?"), e("Dinner, somewhere nice", "What did you order, and whose was better?"), e("Movie night", "Was the movie any good? Did you watch it?"),
    e("The long walk", "How did it get that long?"), e("Cooking at home", "What was it meant to be?"), e("Rainy day in", "Who suggested never leaving?"),
    e("The concert", "Which song did you lose your voice on?"), e("Mini golf grudge match", "Final score. Any cheating?"), e("Breakfast for dinner", "Pancakes. How many?"),
    e("Road trip", "Who drove, who picked the music?"), e("Ice cream run", "Flavors. Judge each other."), e("Karaoke", "Name the song. Name the damage."),
    e("The museum", "Which painting looked like someone you know?"), e("Beach day", "What came home in the bag?"), e("Game night", "Who can't be trusted?"),
    e("The farmers market", "What did you buy and never cook?"), e("The free one", "Proof it doesn't have to cost anything."), e("The fancy one", "What was the occasion?"),
    e("Kitchen dancing", "What was playing?"), e("The do-over", "What went wrong the first time?"), e("Double date", "How are they doing, by the way?"),
    e("The surprise", "Who knew?"), e("Stayed in, no regrets", "Describe the outfit."), e("The next one", "Pick it now. Put a date on it."),
  ],
  cover: () => page("cover", "date-night", "accent", [
    S("ticket", 0.7, 0.85, 7.1, 9.3, { fill: "tint", stroke: "ink", sw: 0.001 }),
    P(1.15, 1.3, 6.2, 5.7, "split", { cy: 0.2 }),
    T("Date night", 1.1, 7.75, 6.3, 1.45, { font: "tall", size: 82, lead: 1.0, caps: true, align: "center", role: "title" }),
    T("Admit two: {A} & {B}", 1.1, 9.3, 6.3, 0.5, { font: "tall", size: 20, align: "center", role: "names" }),
  ]),
  first: () => page("plain", "title", "tint", [
    T("House rules", 1.2, 1.0, 6.3, 1.0, { font: "tall", size: 60, caps: true, role: "names" }),
    ...["Phones down until the food photo is taken.", "Whoever picks the place can't complain about it.", "Every date counts, including the ones on the couch.", "Color in the stars honestly."].map((t, i) => T(t, 1.2, 2.7 + i * 1.25, 5.8, 1.0, { font: "sturdy", size: 22, lead: 1.25, role: `rule${i}` })),
    T("Signed, {A} & {B}", 1.2, 8.9, 6, 0.7, { font: "hand", size: 30, role: "sign" }),
  ]),
  last: () => testPage(), back: backPage("accent"), words: dateWords, pictures: ART,
};

/* ---------- 6. Open when ---------- */
const letterWords: Design[] = [
  { key: "letter", label: "Letter", make: (x) => page("words", "letter", "tint", [
    S("rect", 0.55, 0.6, 6.95, 9.75, { fill: "paper" }),
    T(x.title, 0.95, 0.95, 4.2, 2.3, { font: "display", size: 50, lead: 1.04, color: "accent", role: "title" }),
    P(5.4, 0.95, 1.75, 2.35, "color", { frame: "print", r: 5 }), S("tape", 5.85, 0.78, 0.9, 0.28, { fill: "pop", r: 5 }),
    T("Dear {to},", 0.95, 3.45, 5, 0.6, { font: "hand", size: 26, role: "to" }),
    R(0.95, 4.0, 6.15, 4.9, 0.48, { color: "accent" }), T("", 0.95, 4.1, 6.15, 4.9, { font: "hand", size: 30, lead: 1.4, role: "note" }),
    T("Love, {from}", 0.95, 9.25, 6.15, 0.6, { font: "hand", size: 26, align: "right", role: "from" }),
  ]) },
  { key: "letter-plain", label: "Letter, no photo", make: (x) => page("words", "letter-plain", "paper", [
    T(x.title, 0.8, 0.8, 6.5, 1.5, { font: "display", size: 54, lead: 1.04, color: "accent", role: "title" }),
    T("Dear {to},", 0.8, 2.75, 5, 0.6, { font: "hand", size: 26, role: "to" }),
    R(0.8, 3.35, 6.5, 5.8, 0.48, { color: "accent" }), T("", 0.8, 3.45, 6.5, 5.8, { font: "hand", size: 30, lead: 1.4, role: "note" }),
    T("Love, {from}", 0.8, 9.4, 6.5, 0.6, { font: "hand", size: 26, align: "right", role: "from" }),
  ]) },
];
const openWhen: Template = {
  key: "open-when", name: "Open when", product: "coloring", occasion: ["Long distance", "Birthday"],
  line: "A letter for every mood, with a picture to color while it sinks in.",
  themes: [
    { name: "Blush", paper: "#ffffff", tint: "#f9dfe4", ink: "#2b2030", accent: "#8b2c53", pop: "#f3c969" },
    { name: "Lilac", paper: "#ffffff", tint: "#e2dcf6", ink: "#231c3f", accent: "#4b3a94", pop: "#f7b7d2" },
    { name: "Mint", paper: "#ffffff", tint: "#d6ede4", ink: "#12302a", accent: "#1b6b58", pop: "#ffb48f" },
  ],
  entries: ["you miss me", "you had a bad day", "you can't sleep", "you need a laugh", "we just argued", "you got good news", "you forget how good you are", "it's raining", "you're far from home", "you're nervous", "it's your birthday", "you want a plan", "you're proud of yourself", "you're on a plane", "it's Sunday night", "you want to remember our first date", "you feel stuck", "you need a hug", "you're bored", "you can't decide", "you're homesick", "you did it", "you need to hear it again", "I'm asleep and you're not"].map((t) => r("Open when " + t)),
  cover: () => page("cover", "open-when", "tint", [
    S("rect", 0.75, 3.3, 7.0, 6.7, { fill: "paper" }),
    P(2.2, 0.8, 4.1, 5.3, "split", { frame: "print", r: -3, cy: 0.2 }), S("tape", 3.55, 0.6, 1.4, 0.42, { fill: "pop", r: -3 }),
    T("Open when", 0.9, 6.35, 6.7, 1.35, { font: "display", size: 72, align: "center", color: "accent", lead: 1.0, role: "title" }),
    T("{count} letters from {A} to {B}", 1.1, 7.95, 6.3, 0.7, { font: "hand", size: 27, align: "center", role: "names" }),
    S("heart", 3.95, 8.85, 0.6, 0.58, { stroke: "accent", sw: 0.03 }),
  ]),
  first: () => page("plain", "title", "paper", [
    T("How this works", 1.2, 1.2, 6.2, 0.9, { font: "display", size: 40, color: "accent", role: "names" }),
    T("Don't read it all at once.\n\nFind the page you need today, read the letter, then color the picture. There's no wrong order, and you can come back to any of them.", 1.2, 2.5, 5.9, 4.2, { font: "display", size: 19, lead: 1.5, role: "how" }),
    T("Yours,\n{A}", 1.2, 8.2, 5.9, 1.5, { font: "hand", size: 34, lead: 1.3, role: "sign" }),
  ]),
  last: () => testPage(), back: backPage("accent"), words: letterWords, pictures: ART,
};

/* ---------- magazines ---------- */
const full = (view: PhotoView): Design[] => [
  { key: "bleed", label: "Edge to edge", make: () => page("picture", "bleed", "#ffffff", [P(0, 0, 8.5, 11, view, { bleed: true })]) },
  { key: "margin", label: "White border", make: () => page("picture", "margin", "#ffffff", [P(0.95, 0.75, 6.9, 8.7, view), T("{date}", 0.95, 9.65, 6.9, 0.4, { font: "sans", size: 10, role: "caption" })]) },
  { key: "stack", label: "Two photos", make: () => page("picture", "stack", "#ffffff", [P(0, 0, 8.5, 5.42, view, { bleed: true }), P(0, 5.58, 8.5, 5.42, view, { bleed: true })]) },
  { key: "grid", label: "Four photos", make: () => page("picture", "grid", "accent", [0, 1, 2, 3].map((i) => P(0.75 + (i % 2) * 3.65, 0.7 + Math.floor(i / 2) * 4.9, 3.45, 4.7, view))) },
];
const issueWords: Design[] = [
  { key: "article", label: "Article", make: (x, i) => page("words", "article", "paper", [
    T(x.title, 0.7, 0.6, 6.8, 2.5, { font: "fat", size: 92, lead: 0.94, valign: "bottom", color: i % 2 ? "ink" : "accent", role: "title" }),
    T(x.ask, 0.7, 3.3, 5.8, 0.9, { font: "sans", bold: true, size: 14, lead: 1.35, role: "ask" }),
    S("rule", 0.7, 4.35, 6.8, 0, { stroke: "ink", sw: 0.02 }),
    T(x.body ?? "", 0.7, 4.65, 6.8, 5.6, { font: "news", size: 18, lead: 1.4, cols: 2, role: "note" }),
  ]) },
  { key: "quote", label: "Big quote", make: (x) => page("words", "quote", "accent", [
    T(x.title, 0.7, 0.75, 6.6, 0.5, { font: "sans", bold: true, size: 13, color: "pop", role: "title" }),
    T(x.ask, 0.7, 1.4, 6.9, 7.0, { font: "fat", size: 92, lead: 1.0, color: "paper", role: "ask" }),
    T(x.body ?? "{A}, probably", 0.7, 8.6, 6.4, 1.4, { font: "news", size: 14, italic: true, lead: 1.4, color: "paper", role: "note", valign: "bottom" }),
  ]) },
  { key: "facts", label: "Facts and figures", make: (x) => page("words", "facts", "tint", [
    T(x.title, 0.7, 0.6, 6.8, 1.75, { font: "fat", size: 84, lead: 0.94, valign: "bottom", role: "title" }), T(x.ask, 0.7, 2.45, 6.4, 0.5, { font: "sans", size: 12.5, role: "ask" }),
    ...(x.items ?? [["1", "first message"], ["2", "people who can't pick a restaurant"], ["3", "blankets, one of them stolen"], ["0", "regrets"]] as [string, string][]).slice(0, 5).flatMap(([k, v], j) => [
      S("rule", 0.7, 3.25 + j * 1.4, 6.8, 0, { stroke: "ink", sw: 0.012 }), T(k, 0.7, 3.38 + j * 1.4, 2.5, 1.1, { font: "fat", size: 64, color: "accent", lead: 1.0, role: `k${j}`, valign: "middle" }), T(v, 3.3, 3.38 + j * 1.4, 4.2, 1.1, { font: "news", size: 19, lead: 1.22, role: `v${j}`, valign: "middle" }),
    ]),
  ]) },
];
const issue: Template = {
  key: "us-issue", name: "The Us issue", product: "magazine", occasion: ["Anniversary", "Birthday", "Valentine's"],
  line: "You two on the cover, and an entire magazine of nonsense inside.",
  themes: [
    { name: "Hot pink", paper: "#ffffff", tint: "#ffe0ec", ink: "#1a1116", accent: "#e3125f", pop: "#ffe14d" },
    { name: "Cobalt", paper: "#ffffff", tint: "#dfe8ff", ink: "#0d1230", accent: "#1d3fd1", pop: "#ffb3d1" },
    { name: "Red carpet", paper: "#ffffff", tint: "#f3ece4", ink: "#1c1412", accent: "#b1121d", pop: "#ffffff" },
  ],
  entries: [
    { title: "The cover story", ask: "We sat them down on their own couch and asked the hard questions.", body: "They arrive together, eleven minutes late, each blaming the other.\n\nWho takes longer to get ready? {A} points at {B}. {B} points at {A}. The matter is left open.\n\nWho said it first? There's a pause, and then a grin. Both of them claim it. Neither will back down.\n\nWhat's the secret? Snacks, says one. Listening, says the other. Then they look at each other and agree that it's mostly snacks.\n\nWe leave them arguing gently about what to have for dinner. By the time we reach the door, they've ordered the same thing they always order." },
    { title: "In numbers", ask: "Our research team counted everything.", items: [["1", "first message, rewritten four times"], ["2", "people who can't choose a restaurant"], ["37", "photos taken to get the good one"], ["1", "blanket, technically shared"], ["0", "regrets"]] },
    { title: "Overheard", ask: "“I'm not lost. I'm taking the scenic route.”", body: "Someone in this relationship, more than once" },
    { title: "Reviews are in", ask: "The critics have seen a lot of couples. They came back for this one.", body: "“Five stars. Would date again.”\n{A}\n\n“A triumph. I laughed, I cried, I got the bigger half of the dessert.”\n{B}\n\n“They're very loud when they play cards.”\nA neighbor\n\n“Finally.”\nEveryone who knew them before\n\n“The chemistry is real. So is the washing up.”\nHome & Kitchen desk" },
    { title: "Your horoscope", ask: "The stars only looked at you two this month.", items: [["Love", "Excellent. It's sitting right next to you."], ["Money", "Someone will suggest takeout. Someone will agree."], ["Travel", "A long journey to the good bakery."], ["Luck", "You already used it all when you met."]] },
    { title: "Ask us anything", ask: "Real problems, questionable advice.", body: "Dear Us,\nMy partner steals the blanket every single night. What should I do?\n\nBuy a second blanket. They'll steal that too, but you'll feel better for having tried.\n\nDear Us,\nHow do you decide what to watch?\n\nWe scroll for forty minutes, pick something, and fall asleep. It has never failed us.\n\nDear Us,\nIs it normal to miss someone who's in the next room?\n\nYes. Go and tell them." },
    { title: "Pull quote of the year", ask: "“Text me when you get home” is just “I love you” in a coat.", body: "The editors" },
    { title: "What's in the kitchen", ask: "A tour of the shared shelf.", items: [["3", "hot sauces, all nearly finished"], ["1", "fancy oil nobody's allowed to use"], ["12", "mugs for two people"], ["½", "a chocolate bar, hidden badly"]] },
    { title: "The travel pages", ask: "Where to go when you've got each other and a full phone battery.", body: "The couch. Quiet, close to amenities, and the staff know your order.\n\nThe long way home. Best enjoyed at dusk with the windows down and a song you both pretend not to know all the words to.\n\nThat one spot. You know the one. We won't print the address because it's yours.\n\nSomewhere new. Pack light, take the wrong turn on purpose, and let {B} hold the map. Or don't. We've seen how that goes." },
    { title: "Award season", ask: "This year's winners, as judged by us.", items: [["Best", "Hug at the front door"], ["Best", "Supporting role in a bad day"], ["Most", "Improved cook"], ["Lifetime", "Achievement in putting up with it"]] },
    { title: "Headline of the month", ask: "Local couple still can't believe their luck.", body: "Full story on every page of this magazine" },
    { title: "The quiz", ask: "Whose turn is it? Circle one, then argue.", items: [["A / B", "Who falls asleep first?"], ["A / B", "Who's always cold?"], ["A / B", "Who'd survive a horror film?"], ["A / B", "Who started it?"], ["A / B", "Who's cuter? (Trick question.)"]] },
    { title: "The last word", ask: "A note from the editors before you go.", body: "We made this because phones are where good photos go to be forgotten.\n\nThese ones deserved paper. They deserved to sit on a table and get coffee on them, and to be found in a drawer years from now by someone who says, look how young you were.\n\nThank you for reading. Thank you for being in it. The next issue is already happening, so take more pictures.\n\n{A} & {B}" },
  ],
  cover: () => page("cover", "us-issue", "accent", [
    P(0, 2.7, 8.5, 8.3, "color", { bleed: true, cy: 0.1 }), S("fade", 0, 6.1, 8.5, 4.9, { bleed: true }), S("rect", 0, 0, 8.5, 2.7, { fill: "accent", bleed: true }),
    T("US", 0.35, -0.1, 7.8, 2.9, { font: "fat", size: 226, lead: 0.95, color: "paper", align: "center", role: "title" }),
    T("The one with\n{A} & {B}", 0.55, 6.45, 7.4, 1.6, { font: "fat", size: 52, lead: 1.0, color: "paper", valign: "bottom", role: "names" }),
    T("“We ordered the same thing again”", 0.55, 8.25, 6.6, 0.6, { font: "fat", size: 23, lead: 1.05, color: "pop", role: "line1" }),
    T("Exclusive interview\nReviews, quizzes, one horoscope", 0.55, 9.2, 4.6, 0.8, { font: "sans", bold: true, size: 13, lead: 1.4, color: "paper", role: "line2" }),
    S("rect", 6.35, 9.25, 1.6, 0.95, { fill: "paper" }), S("barcode", 6.5, 9.36, 1.3, 0.55, { fill: "#111111" }), T("Issue {year}", 6.4, 9.93, 1.5, 0.22, { font: "sans", size: 7.5, align: "center", color: "#111111" }),
  ]),
  first: () => page("plain", "contents", "paper", [
    T("Inside", 1.0, 0.7, 6.6, 1.5, { font: "fat", size: 78, color: "accent", role: "names" }),
    T("Editors in chief\n{A} & {B}", 1.0, 2.35, 4, 0.8, { font: "sans", size: 12, lead: 1.5, role: "since" }),
    T("The cover story\nIn numbers\nOverheard\nReviews are in\nYour horoscope\nAsk us anything\nThe travel pages\nThe last word", 1.0, 3.7, 6.5, 6.2, { font: "fat", size: 29, lead: 1.5, role: "how" }),
  ]),
  last: () => page("plain", "credits", "tint", [
    T("Corrections", 0.9, 0.9, 6.4, 1.0, { font: "fat", size: 42, role: "names" }),
    T("An earlier issue said {A} was right about the directions. {A} was not right about the directions.\n\nWe also said {B} “barely snores”. We regret the error.", 0.9, 2.2, 6.4, 6.5, { font: "news", size: 25, lead: 1.45, role: "how" }),
  ]),
  back: backPage("accent"), words: issueWords, pictures: full("color"),
};
const newsWords: Design[] = [
  { key: "front", label: "News page", make: (x, i) => page("words", "front", "paper", [
    T("The Daily Us", 0.6, 0.45, 4, 0.4, { font: "gothic", size: 17, role: "mast" }), T("Page {n}", 5.4, 0.5, 2.1, 0.35, { font: "news", size: 11, align: "right" }), S("rule", 0.6, 0.92, 6.9, 0, { stroke: "ink", sw: 0.02 }),
    T(x.title, 0.6, 1.1, 6.9, 2.35, { font: i % 2 ? "news" : "tall", bold: true, size: i % 2 ? 72 : 82, lead: 1.02, valign: "middle", role: "title" }),
    T(x.ask, 0.6, 3.52, 6.9, 0.65, { font: "news", italic: true, size: 17, lead: 1.3, role: "ask" }), S("rule", 0.6, 4.25, 6.9, 0, { stroke: "ink", sw: 0.008 }),
    T(x.body ?? "", 0.6, 4.5, 6.9, 5.8, { font: "news", size: 17, lead: 1.34, cols: 3, role: "note" }),
  ]) },
  { key: "classifieds", label: "Classifieds", make: (x) => page("words", "classifieds", "paper", [
    T(x.title, 0.6, 0.55, 6.9, 0.95, { font: "gothic", size: 40, align: "center", role: "title" }), S("rule", 0.6, 1.6, 6.9, 0, { stroke: "ink", sw: 0.02 }),
    ...(x.items ?? ([["Lost", "One grey hoodie. Last seen on {B}. Do not expect it back."], ["Wanted", "Someone to choose dinner. No experience needed. Must be firm."], ["For sale", "One argument about parking. Barely used."], ["Found", "The love of my life. Not returning."], ["Notice", "The good pillow is on the left. This is not up for debate."], ["Personal", "{A} seeks {B}. Already found {B}. Just checking."]] as [string, string][])).slice(0, 6).flatMap(([k, v], j) => {
      const cx = 0.6 + (j % 2) * 3.55, cy = 1.85 + Math.floor(j / 2) * 2.8;
      return [S("rect", cx, cy, 3.35, 2.6, { stroke: "ink", sw: 0.012 }), T(k, cx + 0.2, cy + 0.2, 2.95, 0.5, { font: "tall", size: 23, role: `k${j}` }), T(v, cx + 0.2, cy + 0.8, 2.95, 1.65, { font: "news", size: 16.5, lead: 1.26, role: `v${j}` })];
    }),
  ]) },
];
const n = (title: string, ask: string, body: string): Entry => ({ title, ask, body });
const daily: Template = {
  key: "daily-us", name: "The Daily Us", product: "magazine", occasion: ["Birthday", "Anniversary", "Long distance"],
  line: "Your relationship, covered like front page news.",
  themes: [
    { name: "Morning edition", paper: "#ffffff", tint: "#efeae0", ink: "#161412", accent: "#8f1d1d", pop: "#d9c48f" },
    { name: "Salmon pages", paper: "#ffe9dc", tint: "#ffdcc8", ink: "#241812", accent: "#7a2c1a", pop: "#ffffff" },
  ],
  entries: [
    n("Couple still at it", "Experts say there are no signs of slowing down.", "Witnesses confirmed on Thursday that {A} and {B} remain extremely fond of each other.\n\n“We thought it would calm down,” said a friend, who asked not to be named because they'd been told to stop bringing it up. “It did not calm down.”\n\nThe pair were last seen sharing one dessert with two spoons, a decision both insist was the other's idea.\n\nAnalysts expect the trend to continue through the end of the year, with a strong chance of matching pajamas by winter.\n\nThe Daily Us will keep following this story."),
    n("Sources confirm {A} was right", "The admission came late, and under protest.", "In a rare statement, {B} has accepted that {A} was right about the thing.\n\nThe statement, delivered from another room, was brief. “Fine,” it read in full.\n\n{A} has asked for the statement in writing. Talks are ongoing.\n\nThis is the first such admission since records began, though it's thought there may have been others that nobody wrote down.\n\nA small celebration was held in the kitchen."),
    { title: "Classifieds", ask: "" },
    n("Weather: warm, with a chance of takeout", "Your seven day outlook, indoors and out.", "Monday. Slow start. Coffee moving in from the kitchen by eight.\n\nTuesday. Bright spells, mostly around lunchtime when somebody texts.\n\nWednesday. Long. Clearing by evening.\n\nThursday. Nearly Friday. Expect giddiness.\n\nFriday. Takeout, heavy at times.\n\nSaturday. Late sunrise. Pancakes likely across the region.\n\nSunday. Calm. A light melancholy after six, easily treated with a blanket and somebody to share it with."),
    n("Blanket dispute enters new season", "Both sides claim the larger half.", "Negotiators worked through the night but were unable to reach a deal on the blanket.\n\nObservers say {B} controlled most of the territory by two in the morning. {A} launched a counter move at around four, regaining one foot and part of a shoulder.\n\nBy sunrise the two sides had met in the middle, which insiders note is how it ends every time.\n\nA second blanket has been proposed. Neither party is interested."),
    n("The sports pages", "Highlights from a long season of extremely small games.", "Cards. {A} took an early lead and was insufferable about it.\n\nMini golf. {B} played with style and very little accuracy.\n\nParking. A shared effort, with one person driving and the other making a face.\n\nStaying up late. Both teams retired hurt before eleven.\n\nMaking up after an argument. Still unbeaten."),
    n("Science: why you miss someone in the next room", "A groundbreaking study of two people.", "Researchers have confirmed that it's possible to miss a person who is eleven feet away making toast.\n\nThe effect is strongest on Sundays, when it rains, and right after they leave the couch.\n\nThe only known cure is to shout “what are you doing” through the wall.\n\nSide effects include smiling. The team has asked for more funding, more toast, and at least another fifty years."),
    { title: "Letters", ask: "", items: [["Sir", "They walk too slowly on the pavement. Lovely couple otherwise."], ["Madam", "Please ask them to stop holding hands at the self checkout."], ["Editor", "I introduced them. I'd like that printed."], ["To whom", "It gives me hope, frankly."], ["Dear all", "They still owe me a casserole dish."], ["Hello", "More photos of the good one, please. You know which."]] },
    n("Late edition: they'd do it all again", "Asked if they'd change anything, both said the same thing.", "“The first haircut in those photos,” said one.\n\n“Nothing,” said the other, a little too quickly. “Well. Maybe the haircut.”\n\nBeyond that, no changes are planned.\n\nThis paper has covered the story from the beginning and can report that it's a good one. There were delays. There was weather. There were a great many snacks.\n\nIt continues tomorrow."),
  ],
  cover: () => page("cover", "daily-us", "paper", [
    T("The Daily Us", 0.5, 0.4, 7.5, 1.5, { font: "gothic", size: 86, lead: 1.0, align: "center", role: "title" }), S("rule", 0.5, 1.95, 7.5, 0, { stroke: "ink", sw: 0.03 }),
    T("All the news that's about us", 0.5, 2.03, 3.6, 0.35, { font: "news", italic: true, size: 12, role: "tag" }), T("Est. {year}  ·  Priceless", 4.4, 2.03, 3.6, 0.35, { font: "news", size: 12, align: "right", role: "since" }), S("rule", 0.5, 2.42, 7.5, 0, { stroke: "ink", sw: 0.01 }),
    T("{A} and {B} still in love, officials say", 0.5, 2.55, 7.5, 1.9, { font: "tall", size: 53, lead: 1.08, role: "headline" }),
    P(0.5, 4.6, 5.1, 5.5, "mono", { cy: 0.2 }), T("The pair yesterday, looking pleased with themselves.", 0.5, 10.15, 5.1, 0.35, { font: "news", italic: true, size: 10.5, role: "caption" }),
    T("In a development that surprised nobody, {A} and {B} have confirmed they plan to keep going.\n\nThe announcement was made over breakfast and met with a second coffee.\n\nFull coverage inside, along with classifieds, sport, and the weather.", 5.85, 4.55, 2.15, 5.6, { font: "news", size: 15, lead: 1.34, role: "note" }),
  ]),
  first: () => page("plain", "title", "paper", [
    T("From the newsroom", 1.0, 0.9, 6.5, 0.9, { font: "gothic", size: 40, role: "names" }), S("rule", 1.0, 1.9, 6.6, 0, { stroke: "ink", sw: 0.02 }),
    T("This paper has two reporters, two editors and two readers. They're the same two people.\n\nEverything in it is true, except the parts that are funnier.", 1.0, 2.2, 6.3, 3.4, { font: "news", size: 21, lead: 1.42, role: "how" }),
    T("{A} & {B}, publishers", 1.0, 9.4, 6.3, 0.5, { font: "news", italic: true, size: 16, role: "sign" }),
  ]),
  last: () => page("plain", "crossword", "paper", [
    T("Tomorrow's headline", 0.8, 0.9, 6.6, 0.9, { font: "gothic", size: 38, role: "names" }), S("rule", 0.8, 1.9, 6.6, 0, { stroke: "ink", sw: 0.02 }),
    T("Write it yourselves.", 0.8, 2.1, 6.4, 0.6, { font: "news", italic: true, size: 18, role: "how" }), R(0.8, 2.9, 6.6, 6.6, 0.8, { unless: undefined }),
  ]),
  back: backPage("ink"), words: newsWords, pictures: full("mono"),
};

export const TEMPLATES: Template[] = [ourStory, miles, reasons, yearOf, dateNight, openWhen, issue, daily];
export const templateFor = (key: string) => TEMPLATES.find((t) => t.key === key) ?? ourStory;
