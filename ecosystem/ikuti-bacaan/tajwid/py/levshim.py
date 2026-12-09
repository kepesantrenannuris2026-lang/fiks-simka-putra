# Pengganti minimal paket Levenshtein (distance, opcodes) murni Python — dipakai hanya bila Pyodide tidak menyediakannya.
def _tabel(a, b):
    n, m = len(a), len(b)
    d = [[0] * (m + 1) for _ in range(n + 1)]
    for i in range(n + 1): d[i][0] = i
    for j in range(m + 1): d[0][j] = j
    for i in range(1, n + 1):
        ai, row, prev = a[i - 1], d[i], d[i - 1]
        for j in range(1, m + 1):
            row[j] = min(prev[j] + 1, row[j - 1] + 1, prev[j - 1] + (ai != b[j - 1]))
    return d

def distance(a, b):
    if len(a) < len(b): a, b = b, a
    prev = list(range(len(b) + 1))
    for i, ca in enumerate(a, 1):
        cur = [i]
        for j, cb in enumerate(b, 1):
            cur.append(min(prev[j] + 1, cur[j - 1] + 1, prev[j - 1] + (ca != cb)))
        prev = cur
    return prev[-1]

def editops(a, b):
    d, i, j, ops = _tabel(a, b), len(a), len(b), []
    while i > 0 or j > 0:
        if i > 0 and j > 0 and a[i - 1] == b[j - 1] and d[i][j] == d[i - 1][j - 1]: i -= 1; j -= 1; continue
        if i > 0 and j > 0 and d[i][j] == d[i - 1][j - 1] + 1: ops.append(('replace', i - 1, j - 1)); i -= 1; j -= 1; continue
        if i > 0 and d[i][j] == d[i - 1][j] + 1: ops.append(('delete', i - 1, j)); i -= 1; continue
        ops.append(('insert', i, j - 1)); j -= 1
    return ops[::-1]

def opcodes(a, b):
    out, i, j = [], 0, 0
    for tag, si, dj in editops(a, b):
        if si > i or dj > j:
            out.append(('equal', i, si, j, j + (si - i))); i, j = si, j + (si - i)
        if tag == 'replace':
            if out and out[-1][0] == 'replace' and out[-1][2] == si and out[-1][4] == dj:
                out[-1] = ('replace', out[-1][1], si + 1, out[-1][3], dj + 1)
            else: out.append(('replace', si, si + 1, dj, dj + 1))
            i, j = si + 1, dj + 1
        elif tag == 'delete':
            if out and out[-1][0] == 'delete' and out[-1][2] == si: out[-1] = ('delete', out[-1][1], si + 1, j, j)
            else: out.append(('delete', si, si + 1, j, j))
            i = si + 1
        else:
            if out and out[-1][0] == 'insert' and out[-1][4] == dj: out[-1] = ('insert', i, i, out[-1][3], dj + 1)
            else: out.append(('insert', i, i, dj, dj + 1))
            j = dj + 1
    if i < len(a) or j < len(b):
        out.append(('equal', i, len(a), j, len(b)))
    return out
