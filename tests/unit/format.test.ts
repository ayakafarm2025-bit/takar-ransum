import { expect, it } from 'vitest'
import { bacaAngka, berat, hariIni, nf, rupiah, tulisAngka } from '../../src/lib/format'
import { bahanAwal } from '../../src/mesin/data'
import { hitung, kerjaAwal } from '../../src/mesin/hitung'
import { daftarBelanja, teksFormula } from '../../src/mesin/ringkas'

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
