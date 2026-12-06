export function bytes(n: number): string {
  if (n < 1024) return `${n} B`;
  const u = ['KiB', 'MiB', 'GiB', 'TiB'];
  let v = n / 1024, i = 0;
  while (v >= 1024 && i < u.length - 1) { v /= 1024; i++; }
  return `${v.toFixed(v >= 100 ? 0 : 1)} ${u[i]}`;
}

export function duration(sec: number): string {
  if (sec < 0 || !isFinite(sec)) return '—';
  const m = Math.floor(sec / 60), s = Math.floor(sec % 60);
  if (m >= 60) return `${Math.floor(m / 60)} h ${m % 60} min`;
  return m > 0 ? `${m} min ${s.toString().padStart(2, '0')} s` : `${s} s`;
}

export const speed = (bps: number): string => (bps > 0 ? `${bytes(bps)}/s` : '—');

export const clamp = (v: number, lo: number, hi: number): number => Math.min(hi, Math.max(lo, v));

/** Sensowna pojemność partycji danych względem pojemności nośnika i obrazu. */
export function persistChoices(deviceSize: number, imageSize: number): string[] {
  const free = deviceSize - imageSize;
  const out: string[] = [];
  for (const g of [1, 2, 4, 8, 16, 32]) if (free > (g + 1) * 1024 ** 3) out.push(`${g}G`);
  if (free > 512 * 1024 ** 2) out.push('max');
  return out;
}
