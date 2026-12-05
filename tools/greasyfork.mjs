// Wariant dla Greasy Fork: ten sam kod bez komentarzy i zbędnych białych znaków (bez zmiany nazw i bez optymalizacji logiki).
// Greasy Fork przyjmuje kod do 2 097 152 znaków; pełne źródło z komentarzami jest większe.
import { minify } from 'terser';
export const GF_LIMIT = 2097152;
const META = /\/\/ ==UserScript==[\s\S]*?\/\/ ==\/UserScript==\r?\n/;
export async function toGreasyFork(code) {
  const text = Buffer.isBuffer(code) ? code.toString('utf8') : String(code);
  const m = META.exec(text); if (!m) throw Error('Brak bloku ==UserScript==');
  const body = text.slice(m.index + m[0].length);
  const r = await minify(body, { compress: false, mangle: false, format: { comments: false, ascii_only: false } });
  if (r.error || !r.code) throw r.error || Error('terser nie zwrócił kodu');
  const out = m[0].replace(/\r\n/g, '\n') + r.code + '\n';
  if (out.length > GF_LIMIT) throw Error(`Wariant Greasy Fork ma ${out.length} znaków — limit ${GF_LIMIT}`);
  return out;
}
