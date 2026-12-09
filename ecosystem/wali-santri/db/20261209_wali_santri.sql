-- Akses orang tua/wali santri (9 Des 2026): akun TERPISAH dari akun musyrif (public.akun), hanya-baca capaian anak.
-- Username pola musyrif dari nama santri (dua kata pertama, huruf kecil, dipisah titik; bentrok/satu kata → kata
-- berikutnya ikut). Sandi bawaan 'nuris123' disimpan sebagai hash bcrypt (pgcrypto), bukan teks biasa.
CREATE SCHEMA IF NOT EXISTS wali;
REVOKE ALL ON SCHEMA wali FROM anon, authenticated, public;

CREATE TABLE IF NOT EXISTS wali.akun (
  username text PRIMARY KEY,
  santri_id text NOT NULL REFERENCES public.santri(id) ON DELETE CASCADE,
  sandi_hash text NOT NULL,
  sandi_bawaan boolean NOT NULL DEFAULT true,      -- masih memakai sandi bawaan
  aktif boolean NOT NULL DEFAULT true,
  dibuat_pada timestamptz NOT NULL DEFAULT now(),
  sandi_diubah_pada timestamptz,
  masuk_terakhir timestamptz,
  jumlah_masuk integer NOT NULL DEFAULT 0
);
CREATE UNIQUE INDEX IF NOT EXISTS wali_akun_santri ON wali.akun(santri_id);
CREATE TABLE IF NOT EXISTS wali.sesi (
  token text PRIMARY KEY,
  username text NOT NULL REFERENCES wali.akun(username) ON DELETE CASCADE ON UPDATE CASCADE,
  dibuat_pada timestamptz NOT NULL DEFAULT now(),
  kedaluwarsa timestamptz NOT NULL
);
CREATE INDEX IF NOT EXISTS wali_sesi_user ON wali.sesi(username);
-- Pembatas percobaan masuk (per username, jendela 15 menit)
CREATE TABLE IF NOT EXISTS wali.gagal_masuk (username text NOT NULL, waktu timestamptz NOT NULL DEFAULT now());
CREATE INDEX IF NOT EXISTS wali_gagal_user ON wali.gagal_masuk(username, waktu);
CREATE TABLE IF NOT EXISTS wali.audit (id bigserial PRIMARY KEY, username text, aksi text NOT NULL, oleh text, data jsonb, waktu timestamptz NOT NULL DEFAULT now());
ALTER TABLE wali.akun ENABLE ROW LEVEL SECURITY; ALTER TABLE wali.sesi ENABLE ROW LEVEL SECURITY;
ALTER TABLE wali.gagal_masuk ENABLE ROW LEVEL SECURITY; ALTER TABLE wali.audit ENABLE ROW LEVEL SECURITY;
REVOKE ALL ON ALL TABLES IN SCHEMA wali FROM anon, authenticated, public;

-- Username dari nama: huruf a–z & spasi saja.
CREATE OR REPLACE FUNCTION wali.kata_nama(nama text) RETURNS text[] LANGUAGE sql IMMUTABLE AS $$
  SELECT array_remove(regexp_split_to_array(trim(regexp_replace(lower(coalesce(nama,'')), '[^a-z ]+', '', 'g')), '\s+'), '')
$$;

-- Buat akun untuk santri aktif yang belum punya; nonaktifkan akun santri yang keluar. Akun lama tidak diubah namanya.
CREATE OR REPLACE FUNCTION wali.sinkron(oleh text DEFAULT 'sistem') RETURNS jsonb LANGUAGE plpgsql SECURITY DEFINER SET search_path = wali, public, extensions AS $$
DECLARE
  r record; k text[]; n int; u text; dibuat int := 0; nonaktif int; aktif_lagi int; hash text;
BEGIN
  hash := extensions.crypt('nuris123', extensions.gen_salt('bf', 8));
  CREATE TEMP TABLE IF NOT EXISTS _wn(id text, k text[]) ON COMMIT DROP; TRUNCATE _wn;
  INSERT INTO _wn SELECT id, wali.kata_nama(nama) FROM public.santri WHERE aktif;
  -- santri aktif tanpa akun, diurutkan agar hasilnya stabil
  FOR r IN SELECT s.id, s.nama FROM public.santri s WHERE s.aktif AND NOT EXISTS (SELECT 1 FROM wali.akun a WHERE a.santri_id=s.id) ORDER BY s.nama, s.id LOOP
    k := wali.kata_nama(r.nama);
    IF array_length(k,1) IS NULL THEN k := ARRAY['santri']; END IF;
    n := least(2, array_length(k,1)); u := NULL;
    WHILE n <= array_length(k,1) LOOP
      u := array_to_string(k[1:n], '.');
      -- unik terhadap akun yang ada dan terhadap santri aktif lain yang awal namanya sama (agar tidak ada yang "merebut")
      EXIT WHEN NOT EXISTS (SELECT 1 FROM wali.akun WHERE username=u)
        AND NOT EXISTS (SELECT 1 FROM _wn s2 WHERE s2.id<>r.id AND array_to_string(s2.k[1:n], '.') = u);
      n := n + 1; u := NULL;
    END LOOP;
    IF u IS NULL OR EXISTS (SELECT 1 FROM wali.akun WHERE username=u) THEN
      u := array_to_string(k, '.'); n := 2;
      WHILE EXISTS (SELECT 1 FROM wali.akun WHERE username=u) LOOP u := array_to_string(k, '.') || n; n := n + 1; END LOOP;
    END IF;
    INSERT INTO wali.akun(username, santri_id, sandi_hash) VALUES (u, r.id, hash);
    dibuat := dibuat + 1;
  END LOOP;
  UPDATE wali.akun a SET aktif=false FROM public.santri s WHERE s.id=a.santri_id AND NOT s.aktif AND a.aktif;
  GET DIAGNOSTICS nonaktif = ROW_COUNT;
  UPDATE wali.akun a SET aktif=true FROM public.santri s WHERE s.id=a.santri_id AND s.aktif AND NOT a.aktif;
  GET DIAGNOSTICS aktif_lagi = ROW_COUNT;
  DELETE FROM wali.sesi x USING wali.akun a WHERE a.username=x.username AND NOT a.aktif;
  IF dibuat > 0 OR nonaktif > 0 OR aktif_lagi > 0 THEN INSERT INTO wali.audit(aksi, oleh, data) VALUES ('sinkron', oleh, jsonb_build_object('dibuat', dibuat, 'nonaktif', nonaktif, 'aktif_lagi', aktif_lagi)); END IF;
  RETURN jsonb_build_object('dibuat', dibuat, 'nonaktif', nonaktif, 'aktif_lagi', aktif_lagi, 'total', (SELECT count(*) FROM wali.akun WHERE aktif));
END $$;
REVOKE ALL ON FUNCTION wali.sinkron(text) FROM anon, authenticated, public;

-- Masuk: kembalikan token (sesi 180 hari) bila sandi benar; maksimal 10 kali gagal per 15 menit per username.
CREATE OR REPLACE FUNCTION wali.masuk(p_username text, p_sandi text) RETURNS jsonb LANGUAGE plpgsql SECURITY DEFINER SET search_path = wali, public, extensions AS $$
DECLARE a wali.akun; t text; u text := lower(trim(coalesce(p_username,'')));
BEGIN
  IF u = '' OR coalesce(p_sandi,'') = '' THEN RETURN jsonb_build_object('ok', false, 'pesan', 'Isi username dan sandi.'); END IF;
  IF (SELECT count(*) FROM wali.gagal_masuk WHERE username=u AND waktu > now() - interval '15 minutes') >= 10 THEN
    RETURN jsonb_build_object('ok', false, 'pesan', 'Terlalu banyak percobaan. Coba lagi 15 menit lagi.');
  END IF;
  SELECT * INTO a FROM wali.akun WHERE username=u AND aktif;
  IF a.username IS NULL OR a.sandi_hash <> extensions.crypt(p_sandi, a.sandi_hash) THEN
    INSERT INTO wali.gagal_masuk(username) VALUES (u);
    DELETE FROM wali.gagal_masuk WHERE waktu < now() - interval '1 day';
    RETURN jsonb_build_object('ok', false, 'pesan', 'Username atau sandi salah.');
  END IF;
  t := encode(extensions.gen_random_bytes(24), 'hex');
  INSERT INTO wali.sesi(token, username, kedaluwarsa) VALUES (t, a.username, now() + interval '180 days');
  UPDATE wali.akun SET masuk_terakhir=now(), jumlah_masuk=jumlah_masuk+1 WHERE username=a.username;
  DELETE FROM wali.sesi WHERE kedaluwarsa < now();
  RETURN jsonb_build_object('ok', true, 'token', t, 'username', a.username, 'santri_id', a.santri_id, 'sandi_bawaan', a.sandi_bawaan);
END $$;
REVOKE ALL ON FUNCTION wali.masuk(text, text) FROM anon, authenticated, public;

-- Cek sesi → username & santri_id (dipakai fungsi Rapor Pesantren dan API Mutabaah).
CREATE OR REPLACE FUNCTION wali.cek(p_token text) RETURNS TABLE(username text, santri_id text, sandi_bawaan boolean) LANGUAGE sql STABLE SECURITY DEFINER SET search_path = wali, public AS $$
  SELECT a.username, a.santri_id, a.sandi_bawaan FROM wali.sesi s JOIN wali.akun a ON a.username=s.username AND a.aktif
  JOIN public.santri x ON x.id=a.santri_id AND x.aktif
  WHERE s.token=p_token AND s.kedaluwarsa > now()
$$;
REVOKE ALL ON FUNCTION wali.cek(text) FROM anon, authenticated, public;

CREATE OR REPLACE FUNCTION wali.ganti_sandi(p_token text, p_lama text, p_baru text) RETURNS jsonb LANGUAGE plpgsql SECURITY DEFINER SET search_path = wali, public, extensions AS $$
DECLARE a wali.akun;
BEGIN
  SELECT k.* INTO a FROM wali.sesi s JOIN wali.akun k ON k.username=s.username AND k.aktif WHERE s.token=p_token AND s.kedaluwarsa > now();
  IF a.username IS NULL THEN RETURN jsonb_build_object('ok', false, 'pesan', 'Sesi berakhir. Silakan masuk kembali.'); END IF;
  IF a.sandi_hash <> extensions.crypt(coalesce(p_lama,''), a.sandi_hash) THEN RETURN jsonb_build_object('ok', false, 'pesan', 'Sandi lama salah.'); END IF;
  IF length(coalesce(p_baru,'')) < 6 OR length(p_baru) > 72 THEN RETURN jsonb_build_object('ok', false, 'pesan', 'Sandi baru minimal 6 karakter.'); END IF;
  UPDATE wali.akun SET sandi_hash=extensions.crypt(p_baru, extensions.gen_salt('bf', 8)), sandi_bawaan=false, sandi_diubah_pada=now() WHERE username=a.username;
  DELETE FROM wali.sesi WHERE username=a.username AND token<>p_token; -- perangkat lain keluar
  INSERT INTO wali.audit(username, aksi, oleh) VALUES (a.username, 'ganti_sandi', a.username);
  RETURN jsonb_build_object('ok', true);
END $$;
REVOKE ALL ON FUNCTION wali.ganti_sandi(text, text, text) FROM anon, authenticated, public;

-- Pimpinan: kembalikan sandi ke bawaan (nuris123) & keluarkan semua sesi akun itu.
CREATE OR REPLACE FUNCTION wali.reset_sandi(p_username text, oleh text) RETURNS jsonb LANGUAGE plpgsql SECURITY DEFINER SET search_path = wali, public, extensions AS $$
BEGIN
  UPDATE wali.akun SET sandi_hash=extensions.crypt('nuris123', extensions.gen_salt('bf', 8)), sandi_bawaan=true, sandi_diubah_pada=now() WHERE username=p_username;
  IF NOT FOUND THEN RETURN jsonb_build_object('ok', false, 'pesan', 'Akun tidak ditemukan.'); END IF;
  DELETE FROM wali.sesi WHERE username=p_username;
  DELETE FROM wali.gagal_masuk WHERE username=p_username;
  INSERT INTO wali.audit(username, aksi, oleh) VALUES (p_username, 'reset_sandi', oleh);
  RETURN jsonb_build_object('ok', true);
END $$;
REVOKE ALL ON FUNCTION wali.reset_sandi(text, text) FROM anon, authenticated, public;

-- Penerbitan rapor untuk orang tua: {"tahfidz": ["2026/2027-1"], "pesantren": ["2026/2027-1"]}
INSERT INTO rapor_pesantren.pengaturan(key, value, updated_by) VALUES ('wali', '{"tahfidz": [], "pesantren": []}'::jsonb, 'sistem')
ON CONFLICT (key) DO NOTHING;

SELECT wali.sinkron('sistem');

-- API Mutabaah memakai peran terbatas `mutabaah_app`: hanya boleh memanggil cek sesi & status terbit (bukan membaca tabel wali).
CREATE OR REPLACE FUNCTION wali.terbit(p_jenis text, p_ta text, p_sem int) RETURNS boolean LANGUAGE sql STABLE SECURITY DEFINER SET search_path = rapor_pesantren, public AS $$
  SELECT coalesce((SELECT value->p_jenis FROM rapor_pesantren.pengaturan WHERE key='wali') ? (p_ta || '-' || p_sem), false)
$$;
REVOKE ALL ON FUNCTION wali.terbit(text, text, int) FROM anon, authenticated, public;
DO $$ BEGIN
  IF EXISTS (SELECT 1 FROM pg_roles WHERE rolname='mutabaah_app') THEN
    GRANT USAGE ON SCHEMA wali TO mutabaah_app;
    GRANT EXECUTE ON FUNCTION wali.cek(text) TO mutabaah_app;
    GRANT EXECUTE ON FUNCTION wali.terbit(text, text, int) TO mutabaah_app;
  END IF;
END $$;
