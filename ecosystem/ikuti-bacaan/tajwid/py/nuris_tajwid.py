# Jembatan Pyodide → imam.py (HisnLabs/tajweed, Apache-2.0) + quran_transcript (obadx, MIT).
# Menerima tulisan fonetis yang "didengar" model (dari JavaScript) lalu mengembalikan catatan tajwid per kata.
import json, time
import os
os.environ.setdefault('RAPIDFUZZ_IMPLEMENTATION', 'python')  # rapidfuzz murni Python (pyvendor) di Pyodide
try:
    import Levenshtein  # noqa: F401
except ImportError:  # cadangan murni Python bila paket C tidak tersedia di Pyodide
    import sys, levshim
    sys.modules['Levenshtein'] = levshim
from quran_transcript import Aya
import imam

TEMPO = []           # madd alami sepanjang sesi (kalibrasi panjang madd dengan tempo pembaca)
MAKS_KATA_JEDA = 24  # ayat lebih panjang: tanpa pencarian waqf/ibtida di tengah ayat (agar tetap cepat)

def mulai_sesi():
    TEMPO.clear()

def kata_ayat(surah, ayah):
    return Aya(int(surah), int(ayah)).get().uthmani.split(' ')

def analisis(surah, ayah, heard, probs_json, times_json, dari=None, sampai=None):
    """dari/sampai: rentang kata (1-based, inklusif) bila hanya sebagian ayat yang dibaca."""
    t0 = time.time()
    semua = kata_ayat(surah, ayah)
    a = max(1, int(dari)) if dari else 1
    b = min(len(semua), int(sampai)) if sampai else len(semua)
    if b < a: a, b = 1, len(semua)
    words = semua[a - 1:b]
    if len(words) <= MAKS_KATA_JEDA:
        ref = imam.recited(words, heard)
    else:
        ref = imam.expected(words)
    out = imam.listen(ref, heard, heard_probs=json.loads(probs_json), min_prob=0.3, min_prob_jali=0.7,
                      langs=('ar', 'en'), heard_times=json.loads(times_json), tempo=TEMPO)
    kata = [{'word': w['word'], 'index': w['index'] + a - 1, 'stop': w['stop'], 'ok': w['ok'],
             'notes': [{'rule': n['rule'], 'severity': n['severity'], 'msg': n['msg']} for n in w['notes']],
             'madd': [{'rule': m['rule'], 'heard': m['heard']} for m in w['madd']]} for w in out]
    return json.dumps({'surah': surah, 'ayah': ayah, 'kata': kata, 'jumlah_kata': len(semua), 'dari': a, 'sampai': b, 'detik': round(time.time() - t0, 3)}, ensure_ascii=False)
