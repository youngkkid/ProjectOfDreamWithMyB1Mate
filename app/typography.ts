// Russian typography for UI copy: no hanging prepositions, conjunctions or
// particles at line ends, no dash at a line start, no lone word on the last line.
// Use t() for every user-facing string that can wrap: headings, leads, hints.
const NBSP = " ";
// Short words (1–2 letters), 3-letter prepositions and «что», «или» bind to the next word.
const BIND_NEXT =
  /(?<=^|[\s(«„"])((?:[а-яёa-z]{1,2}|без|для|изо|над|обо|под|при|про|что|или)|\d+)\s+(?=\S)/giu;
// Particles bind to the previous word.
const BIND_PREV = /\s+(ли|ль|же|ж|бы|б)(?=[\s.,!?…:;»"]|$)/giu;

export function t(text: string): string {
  let out = text;
  // Repeat so chains like «и в» or «а не» both bind.
  for (let i = 0; i < 2; i++) out = out.replace(BIND_NEXT, (_, word) => word + NBSP);
  out = out.replace(BIND_PREV, NBSP + "$1");
  // A dash stays at the end of the previous line.
  out = out.replace(/\s+([—–])/g, NBSP + "$1");
  // Number and unit or currency stay together.
  out = out.replace(/(\d)\s+(₽|%|мин|ч|дн|руб)/g, "$1" + NBSP + "$2");
  // Last line never holds a single short word (fallback where text-wrap: pretty is unsupported).
  out = out.replace(/\s+(\S{1,10})$/u, (m, last) => (out.length > 32 ? NBSP + last : m));
  return out;
}
