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
json.dump(ring, open(os.path.join(H, 'py.json'), 'w'), ensure_ascii=False, indent=1)
print('ok', info.sha)
