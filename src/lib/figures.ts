/** Numbers of four or more digits, without separators: amounts, counts, years. Reads both 123 and १२३. */
const figures = (text: string) =>
  (text.replace(/[०-९]/g, (d) => String(d.charCodeAt(0) - 0x0966)).match(/\d[\d,]*\d|\d/g) ?? []).map((n) => n.replaceAll(",", "")).filter((n) => n.length >= 4);

/** Figures in `text` that appear nowhere in `source`. A model can misplace a zero; an amount must be copied, not composed. */
export function unsupportedFigures(text: string, source: string): string[] {
  const known = new Set(figures(source));
  return figures(text).filter((n) => !known.has(n));
}
