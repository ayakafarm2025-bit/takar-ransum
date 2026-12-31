import { expect, it } from 'vitest'
import { bacaAngka, berat, hariIni, nf, rupiah, tulisAngka } from '../../src/lib/format'
import { bahanAwal, T, type JenisTernak, type KodeNutrisi } from '../../src/mesin/data'
import { hitung, kerjaAwal, type NilaiNutrisi } from '../../src/mesin/hitung'
import { daftarBelanja, letakNilai, teksFormula, teksSelisih } from '../../src/mesin/ringkas'

it('format Indonesia', () => {
  expect(rupiah(6311.67)).toBe('Rp6.312')
  expect(nf(16.5, 1) + '%').toBe('16,5%')
  expect(berat(42.86)).toBe('42,86 kg')
  expect(berat(0.31)).toBe('310 gram')
  expect(hariIni(new Date(2026, 0, 5))).toBe('2026-01-05')
})
it.each([
  ['16,5', false, 16.5], ['16.5', false, 16.5], ['0.125', false, 0.125], ['2.850', true, 2850], ['6.312', true, 6312],
  ['6312', true, 6312], ['1.250,5', true, 1250.5], ['1,250.5', true, 1250.5], ['Rp6.500', true, 6500], ['0.125', true, 0.125],
  ['12.5', true, 12.5], ['1.250.000', true, 1250000], ['', false, 0], ['5,', false, 5], [',5', false, 0.5],
  ['abc', false, null], ['-5', false, null], ['1.2.3', false, null], ['.', false, null],
])('baca "%s" (ribuan %s)', (s, r, h) => expect(bacaAngka(s, r)).toBe(h))
it('isian yang ditulis ulang tetap terbaca sama', () => {
  for (const x of [0, 0.25, 16.5, 2850, 6312, 1250.5, 1250000])
    for (const r of [true, false]) expect(bacaAngka(tulisAngka(x, r), r)).toBe(x)
})
it('daftar belanja berjumlah sesuai kg dan biaya', () => {
  const h = hitung(kerjaAwal(bahanAwal(2)))
  const d = daftarBelanja(h, 402.5)
  expect(d.reduce((a, b) => a + b.kg, 0)).toBeCloseTo(402.5, 2)
  expect(d.reduce((a, b) => a + b.rp, 0)).toBeCloseTo(402.5 * h.rp, 0)
})
it('teks WhatsApp memuat peringatan dan tanda harga contoh', () => {
  const k = kerjaAwal(bahanAwal(2))
  const t = teksFormula(k, hitung(k))
  expect(t).toContain('Rp6.287/kg (sebagian memakai harga contoh)')
  expect(t).toContain('Jangan diberikan ke ternak muda atau pedaging')
  expect(t).toContain('belum terverifikasi: fosfor tersedia')
})

const nutrisi = (k: KodeNutrisi, nilai: number, lo: number, hi: number, ket: NilaiNutrisi['ket']): NilaiNutrisi => ({ k, nilai, lo, hi, ket, ok: ket === 'cukup', belumVerifikasi: false })
it('selisih nutrisi memakai satuannya dan tidak pernah tertulis nol', () => {
  expect(teksSelisih(nutrisi('pk', 14.96, 16.5, 0, 'kurang'))).toBe('1,5%')
  expect(teksSelisih(nutrisi('em', 2564.4, 2700, 0, 'kurang'))).toBe('136 kkal/kg')
  expect(teksSelisih(nutrisi('ca', 4.4, 3.25, 4.25, 'berlebih'))).toBe('0,15%')
  expect(teksSelisih(nutrisi('p', 0.3462, 0.35, 0, 'kurang'))).toBe('0,004%')
  expect(teksSelisih(nutrisi('pk', 16.5, 16.5, 0, 'cukup'))).toBe('')
  expect(teksSelisih(nutrisi('sk', 5, 0, 0, 'berlebih'))).toBe('') // batasnya tidak diatur
})
it('titik nutrisi berada di daerah aman hanya bila nilainya cukup', () => {
  const cek = (n: NilaiNutrisi) => {
    const x = letakNilai(n)
    const dalam = x >= (n.lo ? 30 : 0) && x <= (n.hi ? 70 : 100)
    expect([n.k, n.nilai, x >= 3 && x <= 97, dalam]).toEqual([n.k, n.nilai, true, n.ok])
  }
  const CAMPURAN: (Record<string, number> | null)[] = [null, { jagung: 60, kapur: 40 }, { jagung: 100 }, { sbm: 70, kapur: 8, dedak: 22 }, { minyak: 100 }]
  let gagal = 0
  for (const a of Object.keys(T) as JenisTernak[]) T[a].f.forEach((p, f) => {
    const k = kerjaAwal(bahanAwal(p[3]), a, f)
    for (const kg of CAMPURAN)
      for (const n of hitung(kg ? { ...k, mode: 'manual', kg } : k).nutrisi) { cek(n); if (!n.ok) gagal++ }
  })
  expect(gagal).toBeGreaterThan(100)
  // Batas yang sama, terbalik, atau tidak diatur tidak boleh menghasilkan letak yang rusak
  cek(nutrisi('ca', 1, 1, 1, 'cukup')); cek(nutrisi('ca', 0.5, 1, 1, 'kurang')); cek(nutrisi('ca', 2, 1, 1, 'berlebih'))
  cek(nutrisi('ca', 1, 1.2, 0.9, 'kurang'))
  expect(letakNilai(nutrisi('sk', 5, 0, 0, 'berlebih'))).toBe(50)
})
