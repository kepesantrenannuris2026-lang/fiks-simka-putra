import { test } from 'node:test'; import assert from 'node:assert/strict';
import { activities, monthTarget, scoreOf, semesterReport, semesterMonths, setLibur, hadir, hariLibur, validateMonth } from '../../src/yaumiyyah/model';
const A = (id: string) => activities.find((a) => a.id === id)!;
const isi = (month: string, k: number) => ({ month, izin: 0, values: Object.fromEntries(activities.map((a) => [a.id, Math.floor(monthTarget(a, month) * k)])) });
test('libur mengurangi target, nilai tidak turun', () => {
  setLibur([]); assert.equal(hadir('2027-01'), 31); assert.equal(scoreOf(A('jamaah'), '2027-01', 105), 67.74);
  setLibur([{ dari: '2026-12-28', sampai: '2027-01-10' }]); assert.equal(hariLibur('2027-01'), 10); assert.equal(hadir('2027-01'), 21);
  assert.equal(monthTarget(A('jamaah'), '2027-01'), 105); assert.equal(scoreOf(A('jamaah'), '2027-01', 105), 100);
  assert.throws(() => validateMonth({ month: '2027-01', izin: 22, values: {} }, '2027-02-01'));
});
test('bulan penuh libur tidak dinilai; cukup 3 bulan', () => {
  setLibur([{ dari: '2027-03-01', sampai: '2027-03-31' }]); assert.equal(scoreOf(A('jamaah'), '2027-03', 0), null);
  const m = semesterMonths(2026, 2), r2 = semesterReport(m, [isi('2027-01', 1), isi('2027-02', 1)]), r3 = semesterReport(m, [isi('2027-01', 1), isi('2027-02', 1), isi('2027-04', 1)]);
  assert.equal(r2.provisional, true); assert.equal(r3.provisional, false); assert.equal(r3.wajib, 3); assert.ok(r3.score! >= 90);
});
test('semester ganjil 2026/2027 tidak lagi berstatus sementara', () => { setLibur([]); assert.equal(semesterReport(semesterMonths(2026, 1), [isi('2026-11', 1)]).provisional, false); });
