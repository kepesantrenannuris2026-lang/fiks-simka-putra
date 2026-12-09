# Uji Actions (1/2): jalur RESMI HisnLabs di CPython sebagai rujukan. Menulis uji/hasil/*.
import json, os, subprocess, sys, time, urllib.request, wave
import numpy as np
from huggingface_hub import HfApi, snapshot_download
H = os.path.join(os.path.dirname(os.path.abspath(__file__)), 'hasil'); os.makedirs(H, exist_ok=True)
info = HfApi().model_info('Hisnlabs/tajweed-v2')
d = snapshot_download('Hisnlabs/tajweed-v2', revision=info.sha, allow_patterns=['onnx/model-int8.onnx', 'config.json', 'imam.py', 'inference.py', 'warsh.py'])
sys.path.insert(0, d)
import inference, imam
from faster_whisper.feature_extractor import FeatureExtractor
from quran_transcript import Aya
AYAT = [(1, 2), (1, 5), (1, 7), (112, 1), (2, 255)]
ring = {'sha': info.sha, 'model_bytes': os.path.getsize(os.path.join(d, 'onnx/model-int8.onnx')), 'ayat': []}
for s, a in AYAT:
    url = f'https://everyayah.com/data/Husary_128kbps/{s:03d}{a:03d}.mp3'
    mp3 = os.path.join(H, f'{s}_{a}.mp3'); wavp = os.path.join(H, f'{s}_{a}.wav')
    urllib.request.urlretrieve(url, mp3)
    subprocess.run(['ffmpeg', '-y', '-loglevel', 'error', '-i', mp3, '-ar', '16000', '-ac', '1', '-sample_fmt', 's16', wavp], check=True)
    os.remove(mp3)
    with wave.open(wavp) as f: x = np.frombuffer(f.readframes(f.getnframes()), '<i2').astype(np.float32) / 32768
    dur = len(x) / 16000
    if dur > 30: x = x[:30 * 16000 - 2 * inference.LEAD]
    t0 = time.time(); heard, probs, times = inference.hear(x, 'hafs', model=os.path.join(d, 'onnx/model-int8.onnx')); t_hear = time.time() - t0
    a2 = np.concatenate([np.zeros(inference.LEAD, np.float32), x, np.zeros(inference.LEAD, np.float32)])
    mel = FeatureExtractor(feature_size=80)(a2, padding=0); mel = mel[:, : min(3000, mel.shape[1] // 2 * 2)]
    mel.astype('<f4').tofile(os.path.join(H, f'{s}_{a}.mel.f32'))
    words = Aya(s, a).get().uthmani.split(' ')
    t0 = time.time(); ref = imam.recited(words, heard) if len(words) <= 24 else imam.expected(words); t_ref = time.time() - t0
    out = imam.listen(ref, heard, heard_probs=probs, min_prob=0.3, min_prob_jali=0.7, langs=('ar', 'en'), heard_times=times)
    ring['ayat'].append({'s': s, 'a': a, 'durasi': dur, 'mel_shape': list(mel.shape), 'heard': heard, 'probs': probs, 'times': times,
                         'ref_ph': ref.phonemes, 't_hear': t_hear, 't_ref': t_ref, 'kata': len(words),
                         'catatan': [{'word': w['word'], 'ok': w['ok'], 'notes': [n['msg']['ar'] for n in w['notes']]} for w in out]})
    # simpan audio terpotong agar JS memakai sampel yang persis sama
    x.astype('<f4').tofile(os.path.join(H, f'{s}_{a}.pcm.f32'))
    os.remove(wavp)
# waktu recited() untuk ayat panjang (2:282) dengan "heard" = rujukan sendiri
w = Aya(2, 282).get().uthmani.split(' '); e = imam.expected(w)
t0 = time.time(); imam.expected(w); ring['t_expected_2_282'] = time.time() - t0; ring['kata_2_282'] = len(w)
import shutil; shutil.copy(os.path.join(d, 'imam.py'), os.path.join(H, 'imam.py')); shutil.copy(os.path.join(d, 'config.json'), os.path.join(H, 'config.json'))
ring['model_path'] = os.path.join(d, 'onnx/model-int8.onnx')
# wheel quran-transcript (murni Python) untuk Pyodide
subprocess.run([sys.executable, '-m', 'pip', 'wheel', '-q', 'quran-transcript==0.7.2', '--no-deps', '-w', H], check=True)
subprocess.run([sys.executable, '-m', 'pip', 'wheel', '-q', 'fuzzysearch', '--no-deps', '-w', os.path.join(H, 'fz')], check=False)
ring['wheels'] = sorted(os.listdir(H)); ring['wheels_fz'] = sorted(os.listdir(os.path.join(H, 'fz'))) if os.path.isdir(os.path.join(H, 'fz')) else []
# levshim vs Levenshtein asli: string acak + string fonem nyata
sys.path.insert(0, os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', 'py'))
import levshim, Levenshtein, random
r = random.Random(7); beda_d = beda_o = 0; n = 0
pool = [x['heard'] for x in ring['ayat']] + [x['ref_ph'] for x in ring['ayat']]
for _ in range(2000):
    if r.random() < 0.5:
        a = ''.join(r.choice('abcdeۦ') for _ in range(r.randint(0, 14))); b = ''.join(r.choice('abcdeۦ') for _ in range(r.randint(0, 14)))
    else:
        base = r.choice(pool)[:r.randint(5, 60)]; b = list(base)
        for _ in range(r.randint(0, 6)):
            k = r.randrange(len(b) + 1); op = r.random()
            if op < 0.33 and b: del b[min(k, len(b) - 1)]
            elif op < 0.66: b.insert(k, r.choice(base))
            elif b: b[min(k, len(b) - 1)] = r.choice(base)
        a, b = base, ''.join(b)
    n += 1; beda_d += levshim.distance(a, b) != Levenshtein.distance(a, b)
    beda_o += levshim.opcodes(a, b) != [tuple(x) for x in Levenshtein.opcodes(a, b)]
ring['levshim'] = {'n': n, 'beda_distance': beda_d, 'beda_opcodes': beda_o}
# imam dengan levshim: apakah catatannya sama?
sys.modules['Levenshtein'] = levshim
import importlib; importlib.reload(imam)
sama = 0
for x in ring['ayat']:
    w = Aya(x['s'], x['a']).get().uthmani.split(' ')
    ref = imam.recited(w, x['heard']) if len(w) <= 24 else imam.expected(w)
    out = imam.listen(ref, x['heard'], heard_probs=x['probs'], min_prob=0.3, min_prob_jali=0.7, langs=('ar', 'en'), heard_times=x['times'])
    sama += [[n['msg']['ar'] for n in o['notes']] for o in out] == [w_['notes'] for w_ in x['catatan']]
ring['imam_levshim_sama'] = f"{sama}/{len(ring['ayat'])}"
sys.modules['Levenshtein'] = Levenshtein; importlib.reload(imam)
# ---- paket Python murni untuk Pyodide: rapidfuzz (fallback python) + fuzzysearch (python) + shim Levenshtein ----
import glob, shutil, tarfile, rapidfuzz
V = os.path.join(H, 'pyvendor'); os.makedirs(V, exist_ok=True); SD = os.path.join(H, 'sdist'); os.makedirs(SD, exist_ok=True)
subprocess.run([sys.executable, '-m', 'pip', 'download', '-q', '--no-binary', ':all:', '--no-deps', '-d', SD, f'rapidfuzz=={rapidfuzz.__version__}', 'fuzzysearch==0.8.1'], check=True)
for t in glob.glob(os.path.join(SD, '*.tar.gz')): tarfile.open(t).extractall(SD)
def salin(pkg):
    src = next(p for p in glob.glob(os.path.join(SD, '*', '**', pkg), recursive=True) if os.path.isfile(os.path.join(p, '__init__.py')))
    for f in glob.glob(os.path.join(src, '**', '*.py'), recursive=True):
        dst = os.path.join(V, pkg, os.path.relpath(f, src)); os.makedirs(os.path.dirname(dst), exist_ok=True); shutil.copy(f, dst)
salin('rapidfuzz'); salin('fuzzysearch')
os.makedirs(os.path.join(V, 'Levenshtein'), exist_ok=True)
shutil.copy(os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', 'py', 'Levenshtein_shim.py'), os.path.join(V, 'Levenshtein', '__init__.py'))
with tarfile.open(os.path.join(H, 'pyvendor.tar.gz'), 'w:gz') as tf:
    for p in sorted(glob.glob(os.path.join(V, '**', '*.py'), recursive=True)): tf.add(p, arcname=os.path.relpath(p, V))
ring['pyvendor_bytes'] = os.path.getsize(os.path.join(H, 'pyvendor.tar.gz')); ring['rapidfuzz'] = rapidfuzz.__version__
# kasus uji: Levenshtein asli (C) → dibandingkan dengan pyvendor di proses terpisah
kasus = []
r = random.Random(11)
for _ in range(3000):
    base = r.choice(pool)[:r.randint(3, 120)]; b = list(base)
    for _ in range(r.randint(0, 10)):
        k = r.randrange(len(b) + 1); op = r.random()
        if op < 0.33 and b: del b[min(k, len(b) - 1)]
        elif op < 0.66: b.insert(k, r.choice(base))
        elif b: b[min(k, len(b) - 1)] = r.choice(base)
    a, b = base, ''.join(b)
    kasus.append([a, b, Levenshtein.distance(a, b), [list(x) for x in Levenshtein.opcodes(a, b)]])
json.dump(kasus, open(os.path.join(H, 'kasus_lev.json'), 'w'), ensure_ascii=False)
import inspect, quran_transcript
qt_dir = os.path.dirname(quran_transcript.__file__)
ring['qt_pakai_lev'] = sorted({m for f in glob.glob(os.path.join(qt_dir, '**', '*.py'), recursive=True) for m in __import__('re').findall(r'Levenshtein\.(\w+)', open(f, encoding='utf8').read())})
ring['qt_pakai_fz'] = sorted({os.path.relpath(f, qt_dir) for f in glob.glob(os.path.join(qt_dir, '**', '*.py'), recursive=True) if 'fuzzysearch' in open(f, encoding='utf8').read()})
cek = subprocess.run([sys.executable, '-c', f'''
import sys, json, os
os.environ["RAPIDFUZZ_IMPLEMENTATION"] = "python"
sys.path.insert(0, {V!r})
import Levenshtein, rapidfuzz
k = json.load(open({os.path.join(H, 'kasus_lev.json')!r}))
bd = sum(Levenshtein.distance(a, b) != d for a, b, d, o in k)
bo = sum([list(x) for x in Levenshtein.opcodes(a, b)] != o for a, b, d, o in k)
print(json.dumps({{"n": len(k), "beda_distance": bd, "beda_opcodes": bo, "lev_file": Levenshtein.__file__, "rf_file": rapidfuzz.__file__}}))
'''], capture_output=True, text=True, env={**os.environ, 'PYTHONNOUSERSITE': '1'})
ring['pyvendor_cek'] = cek.stdout.strip() or cek.stderr[-1500:]
shutil.rmtree(SD, ignore_errors=True)
json.dump(ring, open(os.path.join(H, 'py.json'), 'w'), ensure_ascii=False, indent=1)
print('ok', info.sha)
