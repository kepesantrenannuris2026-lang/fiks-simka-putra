// Kepesantrenan Nuris — Worker di depan aset statis (aset selalu dilayani lebih dulu).
// Worker hanya berjalan bila path tidak ada sebagai aset: fallback rute SPA modul.
// Tidak ada data/kunci di sini; respons API tidak pernah di-cache.
// 26 Des 2026: POST /ai/bantu = rapikan catatan SIMKA (Workers AI), lihat ai.mjs. 1 Jan 2027: POST /ai/tanya = asisten Beranda, lihat asisten.mjs + panduan.mjs.
import { bantuAI } from './ai.mjs';
import { tanyaAI } from './asisten.mjs';
const sec = { 'X-Content-Type-Options': 'nosniff', 'Referrer-Policy': 'same-origin' };
const SPA = ['simka', 'simka-putri', 'yaumiyyah', 'rapor-pesantren'];
// Ujian Praktik Ibadah bergabung ke Mutabaah Yaumiyyah (24 Nov 2026): alamat lama dialihkan ke menu Ujian Praktik.
export default {
  async fetch(request, env) {
    const url = new URL(request.url);
    const p = url.pathname;
    if (p === '/ai/bantu') return bantuAI(request, env, url);
    if (p === '/ai/tanya') return tanyaAI(request, env, url);
    if (!['GET', 'HEAD'].includes(request.method)) return new Response('Method not allowed', { status: 405, headers: { Allow: 'GET, HEAD', ...sec } });
    if (p === '/ujian-praktik' || p.startsWith('/ujian-praktik/')) {
      const seg = p.split('/')[2] || '';
      const tab = { peserta: 'peserta', rekap: 'ujian-rekap', rubrik: 'rubrik', 'bank-soal': 'bank-soal', materi: 'materi' }[seg] || 'peserta';
      return new Response(null, { status: 302, headers: { Location: `/yaumiyyah/#${tab}`, 'Cache-Control': 'no-cache', ...sec } });
    }
    const module = SPA.find((id) => p === `/${id}` || p.startsWith(`/${id}/`));
    if (module && !p.split('/').at(-1).includes('.')) {
      url.pathname = `/${module}/`;
      return env.ASSETS.fetch(new Request(url, request));
    }
    return new Response('Halaman tidak ditemukan', { status: 404, headers: { 'Content-Type': 'text/plain; charset=utf-8', 'Cache-Control': 'no-cache', ...sec } });
  },
};
