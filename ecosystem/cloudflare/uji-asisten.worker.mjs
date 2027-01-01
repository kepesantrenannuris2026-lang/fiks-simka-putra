// Worker uji sementara (tidak pernah dipasang di produksi): POST /<KUNCI> {tanya,riwayat,peran,model?} → jawaban + neuron terpakai.
import { jawabTanya, cariTopik, pesanTanya, uraiJawaban } from './asisten.mjs';
export default { async fetch(req, env) {
  const u = new URL(req.url); if (u.pathname !== '/' + env.KUNCI || req.method !== 'POST') return new Response('x', { status: 404 });
  const b = await req.json(); let pakai = null, mentah = null;
  const AI = { run: async (m, o) => { const r = await env.AI.run(b.model || m, o); pakai = { model: b.model || m, ...(r.usage || {}) }; mentah = r?.choices?.[0]?.message?.content ?? r?.response; return r; } };
  const t = Date.now(), r = await jawabTanya(b, { AI }); return Response.json({ tanya: b.tanya, ...r, ms: Date.now() - t, neuron: pakai?.neurons, masuk: pakai?.prompt_tokens, keluar: pakai?.completion_tokens, mentah });
} };
