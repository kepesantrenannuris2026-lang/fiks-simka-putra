import { chromium } from '/opt/npm-tools/node_modules/playwright-core/index.mjs';
import * as U from '../uji.mjs';
import fs from 'node:fs';
U.api.mushaf = { mulai: Array.from({ length: 6236 }, (_, i) => i).join(','), pjg: '1'.repeat(6236) };
const UI = fs.readFileSync('/home/claude/app/ecosystem/ikuti-bacaan/dist/ui.js', 'utf8');
const MESIN = fs.readFileSync('/home/claude/uji/ikuti/mesin-palsu.js', 'utf8');
import { fx } from './fx.mjs';
const ORIGIN = 'https://kepesantrenan-nuris.kepesantrenannuris.workers.dev';
async function jalan(token, { izinMic = true } = {}) {
  if (!globalThis.__b) globalThis.__b = await chromium.launch({ executablePath: '/usr/bin/google-chrome', args: ['--no-sandbox', '--use-fake-device-for-media-stream', ...(izinMic ? ['--use-fake-ui-for-media-stream'] : [])] });
  const { pg, err, ctx } = await U.buka('/x', 390, 844);
  const log = [];
  await ctx.addInitScript((t) => { if (t) localStorage.setItem('mut_token', t); else localStorage.removeItem('mut_token');
    const asli = navigator.mediaDevices?.getUserMedia?.bind(navigator.mediaDevices); window.__streams = [];
    if (asli) navigator.mediaDevices.getUserMedia = async (c) => { const s = await asli(c); window.__streams.push(s); return s; }; }, token);
  if (!izinMic) await ctx.addInitScript(() => { navigator.mediaDevices.getUserMedia = () => Promise.reject(Object.assign(new Error('Permission denied'), { name: 'NotAllowedError' })); });
  await ctx.route(/functions\/v1\/ikuti-bacaan/, async (r) => {
    const rute = new URL(r.request().url()).pathname.split('/').pop(); const tok = (r.request().headers()['authorization'] || '').replace('Bearer ', '');
    log.push(`${rute}:${tok || '-'}`);
    if (tok !== 'sesi-muhyiddin') return r.fulfill({ status: tok ? 403 : 401, contentType: 'application/json', body: '{"ok":false}' });
    if (rute === 'modul') return r.fulfill({ status: 200, contentType: 'text/javascript', body: UI });
    if (rute === 'mesin') return r.fulfill({ status: 200, contentType: 'text/javascript', body: MESIN });
    return r.fulfill({ status: 200, contentType: 'audio/wav', body: Buffer.alloc(100) });
  });
  const tulis = []; await ctx.route(/functions\/v1\/api$/, (r) => { tulis.push(r.request().postData()); r.fulfill({ status: 200, contentType: 'application/json', body: '{"ok":true}' }); });
  await ctx.route('**/mutabaah/setor', (r) => r.fulfill({ status: 200, contentType: 'text/html; charset=utf-8', body: fx }));
  await pg.goto(ORIGIN + '/mutabaah/setor'); await pg.waitForTimeout(1300);
  return { pg, err, ctx, log, tulis };
}
const hasil = {};
// 1) Tanpa login
{ const { pg, log } = await jalan(''); await pg.waitForTimeout(600);
  const tombol = !!(await pg.$('[data-nsp-buka=z]')); const otomatis = [...log];
  const langsung = await pg.evaluate(async () => (await fetch('https://yvcqcgbzdsrjkskvcmqq.supabase.co/functions/v1/ikuti-bacaan/modul', { method: 'POST' })).status);
  hasil.tanpaLogin = { tombolPemilih: tombol, panggilanOtomatis: otomatis, aksesLangsung: langsung, panel: !!(await pg.$('.nik')) }; await pg.context().close(); }
// 2) Akun lain (sesi sah tetapi bukan akun yang diizinkan)
{ const { pg, log } = await jalan('sesi-akun-lain'); await pg.click('[data-nsp-buka=z]'); await pg.waitForTimeout(600); await pg.click('button[data-tutup]');
  await pg.click('[data-nsp-buka=m]'); await pg.waitForTimeout(600);
  hasil.akunLain = { panel: !!(await pg.$('.nik')), panggilan: log, modulTermuat: await pg.evaluate(() => !!document.getElementById('nik-gaya')) }; await pg.context().close(); }
// 3) Muhyiddin: alur lengkap
{ const { pg, err, log, tulis } = await jalan('sesi-muhyiddin');
  await pg.click('[data-nsp-buka=m]'); await pg.waitForTimeout(700); await pg.click('[data-tab=surat]');
  await pg.screenshot({ path: 'i1.png' });
  await pg.click('[data-nik=mulai]');
  const jejak = new Set(); for (let k = 0; k < 120; k++) { const t = await pg.$eval('.nik', (e) => e.innerText.split('\n').slice(0, 2).join(' ')).catch(() => ''); jejak.add(t); if (k === 25) await pg.screenshot({ path: 'i-live.png' }); if (await pg.evaluate(() => window.__langkahUjiSelesai?.())) break; await pg.waitForTimeout(40); }
  await pg.screenshot({ path: 'i2.png' });
  const tulisSaatDengar = tulis.length;
  await pg.click('[data-nik=henti]'); await pg.waitForTimeout(300);
  const usulan = await pg.$$eval('.nik-usulan li', (a) => a.map((x) => x.textContent));
  const trekSetelahHenti = await pg.evaluate(() => window.__streams.flatMap((s) => s.getTracks().map((t) => t.readyState)));
  await pg.screenshot({ path: 'i3.png' });
  const saran = await pg.$eval('.nik-saran', (e) => e.innerText).catch(() => '-'); await pg.click('[data-nik=pakai-nilai]'); await pg.waitForTimeout(200); const nilaiDipilih = await pg.$eval('.nsp-nilai [aria-pressed=true]', (e) => e.dataset.nilai).catch(() => '-');
  const ringkas = await pg.textContent('.nsp-sum'); const segs = await pg.$$eval('.nsp-seg b', (a) => a.map((x) => x.textContent));
  await pg.screenshot({ path: 'i4.png' });
  const formSebelumOK = await pg.textContent('#st');
  await pg.click('[data-ok]'); await pg.waitForTimeout(900);
  const formSesudahOK = await pg.textContent('#st');
  // tutup lembar saat mendengar → mikrofon mati
  await pg.click('[data-nsp-buka=z]'); await pg.waitForTimeout(400); await pg.click('[data-nik=mulai]'); await pg.waitForTimeout(400);
  const aktif = await pg.evaluate(() => window.__streams.at(-1)?.getTracks().map((t) => t.readyState));
  await pg.click('button[data-tutup]'); await pg.waitForTimeout(300);
  const setelahTutup = await pg.evaluate(() => window.__streams.at(-1)?.getTracks().map((t) => t.readyState));
  // Uji HP ini
  await pg.click('[data-nsp-buka=z]'); await pg.waitForTimeout(400); await pg.click('[data-nik=uji]'); await pg.waitForTimeout(800);
  const uji = await pg.$eval('.nik', (e) => e.innerText); await pg.screenshot({ path: 'i5.png' });
  hasil.muhyiddin = { saran, nilaiDipilih, jejak: [...jejak].filter(Boolean), tulisSaatDengar, usulan, trekSetelahHenti, ringkas, segs, formSebelumOK, formSesudahOK, aktif, setelahTutup, uji, panggilan: [...new Set(log)], galat: err.filter((e) => !/404|Failed to load/.test(e)) };
  await pg.context().close(); }
// 4) Izin mikrofon ditolak
{ const { pg } = await jalan('sesi-muhyiddin', { izinMic: false }); await pg.click('[data-nsp-buka=z]'); await pg.waitForTimeout(600); await pg.click('[data-nik=mulai]'); await pg.waitForTimeout(500);
  const t = await pg.$eval('.nik', (e) => e.innerText); await pg.screenshot({ path: 'i6.png' });
  await pg.click('[data-rg="0"]'); await pg.click('[data-n="78"]'); const manual = await pg.textContent('.nsp-sum');
  hasil.micDitolak = { pesan: t, mesinDipanggil: await pg.evaluate(() => window.__mesinPanggilan || null), manual }; }
console.log(JSON.stringify(hasil, null, 1));
await globalThis.__b.close();
