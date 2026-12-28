// Web Push tanpa pustaka luar: VAPID (RFC 8292) + enkripsi aes128gcm (RFC 8291) memakai WebCrypto.
// Kunci VAPID dibuat sekali oleh fungsi ini dan disimpan di cadangan_sistem.pengaturan (kunci 'vapid_portal');
// kunci privat tidak pernah dikirim ke klien.
type Q = (sql: string, args?: unknown[]) => Promise<{ rows: any[] }>;
export type Langganan = { endpoint: string; p256dh: string; auth: string };

const te = new TextEncoder();
export const b64u = (b: ArrayBuffer | Uint8Array) => {
  const u = b instanceof Uint8Array ? b : new Uint8Array(b);
  let s = ''; for (let i = 0; i < u.length; i++) s += String.fromCharCode(u[i]);
  return btoa(s).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
};
export const ub64 = (s: string) => {
  const t = s.replace(/-/g, '+').replace(/_/g, '/'); const pad = (4 - (t.length % 4)) % 4;
  return Uint8Array.from(atob(t + '='.repeat(pad)), (c) => c.charCodeAt(0));
};
const gabung = (...xs: Uint8Array[]) => { const o = new Uint8Array(xs.reduce((n, x) => n + x.length, 0)); let i = 0; for (const x of xs) { o.set(x, i); i += x.length; } return o; };

let cache: { pub: string; key: CryptoKey } | null = null;
export async function vapid(q: Q) {
  if (cache) return cache;
  let row = (await q(`SELECT nilai FROM cadangan_sistem.pengaturan WHERE kunci='vapid_portal'`)).rows[0];
  if (!row) {
    const kp = await crypto.subtle.generateKey({ name: 'ECDSA', namedCurve: 'P-256' }, true, ['sign', 'verify']) as CryptoKeyPair;
    const jwk = await crypto.subtle.exportKey('jwk', kp.privateKey);
    const pub = b64u(await crypto.subtle.exportKey('raw', kp.publicKey));
    await q(`INSERT INTO cadangan_sistem.pengaturan(kunci,nilai,diubah) VALUES('vapid_portal',$1,now()) ON CONFLICT (kunci) DO NOTHING`, [JSON.stringify({ jwk, pub })]);
    row = (await q(`SELECT nilai FROM cadangan_sistem.pengaturan WHERE kunci='vapid_portal'`)).rows[0];
  }
  const v = JSON.parse(row.nilai);
  const key = await crypto.subtle.importKey('jwk', v.jwk, { name: 'ECDSA', namedCurve: 'P-256' }, false, ['sign']);
  cache = { pub: v.pub, key };
  return cache;
}

async function hkdf(salt: Uint8Array, ikm: Uint8Array, info: Uint8Array, len: number) {
  const k = await crypto.subtle.importKey('raw', ikm, 'HKDF', false, ['deriveBits']);
  return new Uint8Array(await crypto.subtle.deriveBits({ name: 'HKDF', hash: 'SHA-256', salt, info }, k, len * 8));
}

async function enkripsi(s: Langganan, data: Uint8Array) {
  const uaPub = ub64(s.p256dh), authSecret = ub64(s.auth);
  const as = await crypto.subtle.generateKey({ name: 'ECDH', namedCurve: 'P-256' }, true, ['deriveBits']) as CryptoKeyPair;
  const asPub = new Uint8Array(await crypto.subtle.exportKey('raw', as.publicKey));
  const uaKey = await crypto.subtle.importKey('raw', uaPub, { name: 'ECDH', namedCurve: 'P-256' }, false, []);
  const shared = new Uint8Array(await crypto.subtle.deriveBits({ name: 'ECDH', public: uaKey } as any, as.privateKey, 256));
  const ikm = await hkdf(authSecret, shared, gabung(te.encode('WebPush: info\0'), uaPub, asPub), 32);
  const salt = crypto.getRandomValues(new Uint8Array(16));
  const cek = await hkdf(salt, ikm, te.encode('Content-Encoding: aes128gcm\0'), 16);
  const nonce = await hkdf(salt, ikm, te.encode('Content-Encoding: nonce\0'), 12);
  const k = await crypto.subtle.importKey('raw', cek, 'AES-GCM', false, ['encrypt']);
  const ct = new Uint8Array(await crypto.subtle.encrypt({ name: 'AES-GCM', iv: nonce }, k, gabung(data, new Uint8Array([2]))));
  const head = new Uint8Array(21); head.set(salt, 0); new DataView(head.buffer).setUint32(16, 4096); head[20] = asPub.length;
  return gabung(head, asPub, ct);
}

async function jwt(aud: string, key: CryptoKey) {
  const h = b64u(te.encode(JSON.stringify({ typ: 'JWT', alg: 'ES256' })));
  const p = b64u(te.encode(JSON.stringify({ aud, exp: Math.floor(Date.now() / 1000) + 12 * 3600, sub: 'https://kepesantrenan-nuris.kepesantrenannuris.workers.dev' })));
  const sig = await crypto.subtle.sign({ name: 'ECDSA', hash: 'SHA-256' }, key, te.encode(h + '.' + p));
  return h + '.' + p + '.' + b64u(sig);
}

// Hanya layanan push resmi peramban (mencegah alamat sembarang).
export const endpointSah = (e: string) => {
  try { const u = new URL(e); return u.protocol === 'https:' && /(^|\.)(fcm\.googleapis\.com|push\.apple\.com|push\.services\.mozilla\.com|notify\.windows\.com|push\.api\.chrome\.google\.com)$/.test(u.hostname); } catch { return false; }
};

/** Kirim ke banyak langganan. Langganan kedaluwarsa (404/410) dihapus. */
export async function kirimPush(q: Q, subs: Langganan[], pesan: Record<string, unknown>) {
  const v = await vapid(q); const data = te.encode(JSON.stringify(pesan));
  let terkirim = 0, gagal = 0; const antre = [...subs];
  await Promise.all(Array.from({ length: 6 }, async () => {
    while (antre.length) {
      const s = antre.shift()!;
      try {
        const body = await enkripsi(s, data);
        const r = await fetch(s.endpoint, { method: 'POST', headers: { Authorization: `vapid t=${await jwt(new URL(s.endpoint).origin, v.key)}, k=${v.pub}`, 'Content-Encoding': 'aes128gcm', 'Content-Type': 'application/octet-stream', TTL: '172800', Urgency: 'normal' }, body, signal: AbortSignal.timeout(10000) });
        await r.body?.cancel();
        if (r.status === 404 || r.status === 410) { await q('DELETE FROM portal.push_langganan WHERE endpoint=$1', [s.endpoint]); gagal++; }
        else if (r.ok) { terkirim++; await q('UPDATE portal.push_langganan SET dipakai_pada=now() WHERE endpoint=$1', [s.endpoint]); }
        else gagal++;
      } catch { gagal++; }
    }
  }));
  return { terkirim, gagal };
}
