# Paket "Levenshtein" untuk Pyodide: meneruskan ke implementasi Python murni rapidfuzz (MIT) — sama dengan yang
# dipakai paket Levenshtein asli (yang berbasis rapidfuzz C++). Diverifikasi identik pada uji Actions.
import os
os.environ.setdefault('RAPIDFUZZ_IMPLEMENTATION', 'python')
from rapidfuzz.distance.Levenshtein import distance, editops, opcodes, normalized_distance, normalized_similarity, similarity  # noqa: F401
from rapidfuzz.distance import Indel as _Indel

def ratio(s1, s2, *, processor=None, score_cutoff=None):
    return _Indel.normalized_similarity(s1, s2, processor=processor, score_cutoff=score_cutoff)
