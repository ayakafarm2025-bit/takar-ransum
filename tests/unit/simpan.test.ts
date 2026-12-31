import 'fake-indexeddb/auto'
import { beforeEach, expect, it } from 'vitest'
import { bacaCadangan, buatCadangan, pulihkan } from '../../src/simpan/cadangan'
import { catatHarga, db, gandakanFormula, mejaAwal, riwayat, simpanMeja, tambahFormula, terbaru } from '../../src/simpan/db'

beforeEach(async () => { await Promise.all([db.formula.clear(), db.harga.clear(), db.lain.clear()]) })

it('formula disimpan dan digandakan dengan nama berbeda', async () => {
  const id = await tambahFormula('Kandang A', mejaAwal().kerja)
  const f = (await db.formula.get(id))!
  await gandakanFormula(f)
  await gandakanFormula(f)
  expect((await db.formula.toArray()).map((x) => x.nama)).toEqual(['Kandang A', 'Kandang A (salinan)', 'Kandang A (salinan 2)'])
})
it('riwayat harga: satu per hari, terbaru di atas, nol tidak dicatat', async () => {
  await db.harga.put({ bahanId: 'jagung', tanggal: '2025-01-02', nama: 'Jagung giling', rp: 5500 })
  await catatHarga({ id: 'jagung', n: 'Jagung giling' }, 6)
  await catatHarga({ id: 'jagung', n: 'Jagung giling' }, 6200)
  await catatHarga({ id: 'jagung', n: 'Jagung giling' }, 0)
  expect((await riwayat('jagung')).map((x) => x.rp)).toEqual([6200, 5500])
  expect(terbaru(await db.harga.toArray())).toEqual({ jagung: 6200 })
})
it('cadangkan lalu pulihkan mengembalikan semua data', async () => {
  await tambahFormula('Kandang A', mejaAwal().kerja)
  await catatHarga({ id: 'jagung', n: 'Jagung giling' }, 6200)
  await simpanMeja({ ...mejaAwal(), formulaId: 999, kotor: true })
  const teks = JSON.stringify(await buatCadangan())
  await db.formula.clear(); await db.harga.clear()
  await tambahFormula('Lain', mejaAwal().kerja)
  await pulihkan(bacaCadangan(teks))
  const c = await buatCadangan()
  const asal = JSON.parse(teks)
  expect(c.formula).toEqual(asal.formula)
  expect(c.harga).toEqual(asal.harga)
  expect(c.meja.kerja).toEqual(asal.meja.kerja)
  expect(c.meja.formulaId).toBeNull()
})
it('strain ikut dicadangkan, dan data lama tanpa strain tetap terbaca', async () => {
  const kerja = mejaAwal().kerja
  await tambahFormula('Lama', kerja)
  await tambahFormula('Baru', { ...kerja, a: 'kub', strain: 'Kedu Hitam', strainSendiri: true })
  const c = bacaCadangan(JSON.stringify(await buatCadangan()))
  expect(c.formula[0].isi).not.toHaveProperty('strain')
  expect(c.formula[1].isi).toMatchObject({ strain: 'Kedu Hitam', strainSendiri: true })
})
it('minggu umur ikut dicadangkan, dan minggu di luar fase ditolak', async () => {
  await tambahFormula('Minggu 3', { ...mejaAwal().kerja, a: 'kub', f: 0, minggu: 3 })
  const c = JSON.parse(JSON.stringify(await buatCadangan()))
  expect(bacaCadangan(JSON.stringify(c)).formula[0].isi.minggu).toBe(3)
  c.formula[0].isi.minggu = 9
  expect(() => bacaCadangan(JSON.stringify(c))).toThrow('minggu umur')
})
it('versi acuan formula lama ikut dicadangkan', async () => {
  const kerja = mejaAwal().kerja
  for (const acuan of [undefined, 2, 3]) await tambahFormula(String(acuan), { ...kerja, acuan })
  const c = bacaCadangan(JSON.stringify(await buatCadangan()))
  expect(c.formula.map((f) => f.isi.acuan)).toEqual([undefined, 2, 3])
})
it('file rusak ditolak dengan pesan jelas', async () => {
  const c = JSON.parse(JSON.stringify(await buatCadangan()))
  expect(() => bacaCadangan('halo')).toThrow('bukan file cadangan')
  expect(() => bacaCadangan('null')).toThrow('bukan cadangan Takar Ransum')
  expect(() => bacaCadangan('{"aplikasi":"lain"}')).toThrow('bukan cadangan Takar Ransum')
  expect(() => bacaCadangan(JSON.stringify({ ...c, versi: 2 }))).toThrow('lebih baru')
  c.meja.kerja.b[0].v[0] = 'x'
  expect(() => bacaCadangan(JSON.stringify(c))).toThrow('nutrisi Jagung giling')
})
