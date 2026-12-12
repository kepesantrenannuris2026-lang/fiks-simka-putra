// Direktori WhatsApp musyrif/ah — sumber sama dengan Mutabaah Tahfidz (public.meta 'wa_direktori', [nama, wa, bagian]),
// ditambah nomor yang disimpan pimpinan di Monitoring (kinerja.pengaturan 'wa': {username: '62…'}). Hanya dipakai di server.
type Q = (sql: string, args?: unknown[]) => Promise<{ rows: any[] }>;
const TITLE = /^(ustadzah|ustadz|usth|ustz|ust)\.?\s+/i;
const base = (n: string) => String(n || '').replace(TITLE, '').split(',')[0].toLowerCase().replace(/[^a-z\s]/g, ' ').replace(/\s+/g, ' ').trim();
const squash = (s: string) => s.replace(/(.)\1+/g, '$1');
const toks = (s: string) => squash(s).split(' ').filter((t) => t.length > 1);
let idx: { b: string; t: string[]; wa: string }[] = []; let dimuat = 0;
export async function muatDirektori(q: Q) {
  if (idx.length && Date.now() - dimuat < 300000) return;
  const list = (await q(`SELECT value FROM public.meta WHERE key='wa_direktori'`)).rows[0]?.value || [];
  idx = (Array.isArray(list) ? list : []).map(([nama, wa]: any) => ({ b: squash(base(nama)), t: toks(base(nama)), wa: String(wa || '') }));
  dimuat = Date.now();
}
/** Nomor WA (62…) untuk nama akun; kosong bila tidak yakin (sama dengan pencocokan Mutabaah Tahfidz). */
export function waNama(nama: string): string {
  const b = squash(base(nama)), t = toks(base(nama));
  let hit = idx.find((x) => x.b === b);
  if (!hit && t.length) {
    const s = idx.map((x) => { const c = x.t.filter((w) => t.includes(w)).length; return { x, s: c / Math.min(x.t.length, t.length), c }; })
      .filter((r) => r.s >= 0.99 || (r.c >= 2 && r.s >= 0.66)).sort((a, b2) => b2.s - a.s || b2.c - a.c);
    if (s.length && (s.length === 1 || s[0].s > s[1].s || s[0].c > s[1].c)) hit = s[0].x;
  }
  return hit?.wa || '';
}
