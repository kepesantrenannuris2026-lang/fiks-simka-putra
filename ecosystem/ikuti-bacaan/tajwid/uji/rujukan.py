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
json.dump(ring, open(os.path.join(H, 'py.json'), 'w'), ensure_ascii=False, indent=1)
print('ok', info.sha)
