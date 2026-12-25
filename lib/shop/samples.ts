import type { Photo } from "./types";
/** Real photos and the line art made from them, already published on the Lovla blog. */
const s = (id: string, name: string, taken: string, palette: string[]): Photo => ({
  id: `sample-${id}`, src: `/shop/samples/${id}-photo.webp`, line: `/shop/samples/${id}-line.webp`, name, w: 1122, h: 1402, taken, palette, sample: true,
});
export const SAMPLES: Photo[] = [
  s("lean", "Leaning in", "2025-10-04T15:20:00Z", ["#7f93ad", "#5e5f45", "#cf6d2b", "#1f1c1f", "#d9b48f"]),
  s("field", "Pumpkin field", "2025-10-11T14:05:00Z", ["#e8ddca", "#8c3b2a", "#c8662a", "#5f7f9f", "#3a2a24"]),
  s("city", "City lights", "2025-10-18T18:40:00Z", ["#4a6486", "#7c2f22", "#e08a35", "#d9c7a5", "#2a2322"]),
  s("selfie", "Arm's length", "2025-10-25T13:10:00Z", ["#5f86ab", "#b08a5d", "#e07a2c", "#2c2320", "#e3c7a8"]),
  s("night", "After dark", "2025-10-31T20:15:00Z", ["#5b1f2c", "#48503a", "#b85a2a", "#8a4a38", "#201615"]),
];
