import { describe, expect, it } from 'vitest'
import { acuanLama, B0, bahanAwal, belumTerverifikasi, FASE_AWAL, faseUntuk, LAMA, MINGGU, MINGGU_AKHIR, NK, NN, STARTER_KUB1, T, tinggiKalsium, URUTAN, type Bahan, type JenisTernak, lengkapi, makanAcuan, makanLama } from '../../src/mesin/data'
import { calc, cekBatas, check, hitung, kerjaAwal, solve, ubahCampuran } from '../../src/mesin/hitung'
import { judul } from '../../src/mesin/ringkas'
import { tampil1, v1 } from './v1'

const daftarFase = (x: typeof T) => (Object.keys(x) as JenisTernak[]).flatMap((a) => x[a].f.map((p, f) => ({ a, f, p, nama: `${T[a].n}: ${p[0]}` })))
const semua = daftarFase(T)
const lama = daftarFase(LAMA)
const jumlah = (x: number[]) => x.reduce((a, b) => a + b, 0)
const sah = (on: Bahan[], pct: number[]) => {
  expect(Math.abs(jumlah(pct) - 100)).toBeLessThan(1e-6)
  on.forEach((b, i) => {
    expect(pct[i], b.n).toBeLessThanOrEqual(b.max + 1e-9)
    expect(pct[i], b.n).toBeGreaterThanOrEqual(Math.min(b.min, b.max) - 1e-9)
  })
}

describe('data sama persis dengan versi 1', () => {
  it('acuan lama 4 ternak, 11 fase, dan bahan selain konsentrat', () => {
    expect(lama).toHaveLength(11)
    expect(B0).toHaveLength(20)
    expect(LAMA).toEqual(v1.T)
    // Konsentrat memakai batas mutu SNI sejak acuan konsentrat diganti; bahan lain tetap seperti versi 1
    const lain = (b: readonly (readonly unknown[])[]) => b.filter((x) => !String(x[0]).startsWith('kons'))
    expect(lain(B0)).toEqual(lain(v1.B0))
    expect(NK).toEqual(v1.NK)
    expect(NN).toEqual(v1.NN)
  })
})

it('target yang berlaku sama dengan angka yang disetujui pemilik (31-12-2026)', () => {
  // [umur, pk, em, sk maks, ca min, ca maks, lys, met]; fosfor diperiksa terpisah
  const setuju: Record<JenisTernak, (string | number)[][]> = {
    petelur: [
      ['0–4 minggu', 20, 2900, 6, .8, 1.2, 1, .5], ['5–10 minggu', 19, 2800, 7, .8, 1.2, .9, .4], ['11–16 minggu', 15.5, 2700, 8, .8, 1.2, .7, .3],
      ['17–18 minggu', 16, 2700, 8, 2, 2.7, .75, .35], ['19–50 minggu', 16.5, 2700, 7, 3.25, 4.25, .8, .4], ['di atas 50 minggu', 16, 2650, 8, 3.5, 4.5, .75, .35]],
    kub: [['0–4 minggu', 21, 2850, 7, .9, 1.2, .95, .4], ['5–20 minggu', 17.5, 2800, 7, .9, 1.1, .9, .4], ['di atas 20 minggu', 16.1, 2800, 8, 3.2, 4, .9, .4]],
    itik: [['0–6 minggu', 18, 2700, 8, .8, 1.2, .85, .38], ['7–18 minggu', 15, 2600, 9, .8, 2, .65, .3], ['di atas 18 minggu', 17, 2650, 10, 2.9, 4.25, .9, .4]],
    bebek: [['1–30 hari', 20, 2850, 5, .8, 1.2, 1, .37], ['di atas 30 hari', 18, 2900, 5, .8, 1.2, .75, .28]],
  }
  for (const a of Object.keys(T) as JenisTernak[]) {
    expect([...URUTAN[a]].sort()).toEqual(T[a].f.map((_, i) => i))
    expect(URUTAN[a].map((i) => { const [n, t] = T[a].f[i]; return [n.split(', ')[1], ...t.slice(0, 5), t[6], t[7]] })).toEqual(setuju[a])
    // Fosfor dan kolom batas tidak berubah dari versi 1
    LAMA[a].f.forEach((p, i) => { expect(T[a].f[i][1][5]).toBe(p[1][5]); expect(T[a].f[i][3]).toBe(p[3]) })
  }
  expect(T.petelur.n).toBe('Ayam petelur')
  expect(T.kub.n).toBe('Ayam kampung')
})

it('minggu ayam kampung berurutan, lengkap, dan rata-ratanya sama dengan jumlah makan fase', () => {
  const [s, g, b] = MINGGU.kub!
  expect([...s, ...g, ...b].map(([m]) => m)).toEqual(Array.from({ length: 25 }, (_, i) => i + 1))
  const rata = (x: [number, number][]) => x.reduce((a, [, y]) => a + y, 0) / x.length
  expect(rata(s)).toBe(T.kub.f[0][2])
  expect(Math.round(rata(g))).toBe(T.kub.f[1][2])
  expect(b.at(-1)).toEqual([MINGGU_AKHIR, T.kub.f[2][2]])
  expect(s.concat(g, b).map(([, y]) => y)).toEqual([5, 13, 20, 27, 32, 36, 52, 58, 77, 84, 92, 93, 97, 98, 99, 102, 106, 109, 110, 110, 120, 120, 120, 120, 120])
  const k = kerjaAwal(bahanAwal(1), 'kub', 1)
  expect(makanAcuan({ ...k, minggu: 9 })).toBe(77)
  expect([makanLama({ ...k, gram: 59 }), makanLama({ ...k, minggu: 9, gram: 50 })]).toEqual([true, true])
  expect([makanLama(k), makanLama({ ...k, gram: 70 }), makanLama({ ...k, minggu: 5, gram: 32 })]).toEqual([false, false, false])
  expect(judul(k)).toBe('Ayam kampung, Grower, 5–20 minggu')
  expect(judul({ ...k, minggu: 9 })).toBe('Ayam kampung, Grower, minggu ke-9')
})

it('semua fase yang berlaku bisa dipenuhi dengan bahan bawaan', () => {
  for (const { a, f, p, nama } of semua) {
    const h = hitung(kerjaAwal(bahanAwal(p[3]), a, f))
    sah(h.on, h.pct)
    expect(h.memenuhi, nama).toBe(true)
  }
})

it('peringatan kalsium muncul di prelayer dan semua fase bertelur saja', () => {
  expect(semua.filter((x) => tinggiKalsium(x.p)).map((x) => `${x.a}${x.f}`)).toEqual(['petelur2', 'petelur4', 'petelur5', 'kub2', 'itik2'])
  for (const a of Object.keys(T) as JenisTernak[]) expect(T[a].f[FASE_AWAL[a]]).toBeDefined()
})

describe.each(lama)('$nama', ({ a, f, p }) => {
  const on = bahanAwal(p[3]).filter((b) => b.on)
  const on1 = v1.fresh(p[3]).filter((b) => b.on)
  it('solve identik dengan versi 1', () => expect(solve(on, p[1])).toEqual(v1.solve(on1, p[1])))
  it('calc dan check identik dengan versi 1', () => {
    const x = v1.solve(on1, p[1])
    expect(calc(on, x)).toEqual(v1.calc(on1, x))
    expect(check(calc(on, x).v, p[1])).toEqual(v1.check(v1.calc(on1, x).v, p[1]))
  })
  it('biaya tampil berselisih di bawah Rp1 per kg dan susunannya sama', () => {
    const h = hitung({ ...kerjaAwal(bahanAwal(p[3]), a, f), t: [...p[1]], acuan: undefined })
    const lama = tampil1(on1, p[1])
    expect(Math.abs(h.rp - lama.rp)).toBeLessThan(1)
    h.pct.forEach((x, i) => expect(Math.abs(x - lama.pct[i])).toBeLessThan(0.0151))
    sah(h.on, h.pct)
    expect(h.memenuhi).toBe(true)
  })
})

it('total 100% dan dalam batas untuk 1.500 susunan acak, dan status selalu jujur', () => {
  let s = 7
  const acak = () => (s = (s * 16807) % 2147483647) / 2147483647
  let mustahil = 0, tidakCukup = 0
  for (let n = 0; n < 1500; n++) {
    const { a, f, p } = semua[Math.floor(acak() * semua.length)]
    const b = bahanAwal(p[3]).map((x) => ({
      ...x, on: acak() < 0.55, rp: Math.round(x.rp * (0.4 + acak() * 2)),
      max: acak() < 0.3 ? Math.round(acak() * 1000) / 10 : x.max, min: acak() < 0.05 ? Math.round(acak() * 50) / 10 : x.min,
    }))
    const h = hitung(kerjaAwal(b, a, f))
    if (h.galat) { mustahil++; expect(h.memenuhi).toBe(false); expect(cekBatas(h.on)).not.toBeNull(); continue }
    sah(h.on, h.pct)
    const tercapai = check(calc(h.on, h.pct).v, p[1]).every((c) => c[0])
    expect(h.memenuhi).toBe(tercapai)
    if (!tercapai) { tidakCukup++; expect(h.pesan).toMatch(/^Belum memenuhi target\. (Kurang|Berlebih): /) }
  }
  expect(mustahil).toBeGreaterThan(50)
  expect(tidakCukup).toBeGreaterThan(50)
})

describe('pesan batas', () => {
  const dgn = (ubah: (b: Bahan) => Bahan) => hitung(kerjaAwal(bahanAwal(2).map(ubah)))
  it('batas maksimum terlalu kecil', () => {
    const h = dgn((b) => ({ ...b, on: b.id === 'jagung' || b.id === 'garam' }))
    expect(h.galat).toContain('tidak bisa mencapai 100%')
    expect(h.galat).toContain('70.25%')
    expect(h.memenuhi).toBe(false)
  })
  it('batas minimum terlalu besar', () => expect(dgn((b) => ({ ...b, min: 20, max: 70 })).galat).toContain('melebihi 100%'))
  it('minimum di atas maksimum', () => expect(dgn((b) => (b.id === 'dedak' ? { ...b, min: 30 } : b)).galat).toContain('Dedak'))
  it('tanpa bahan', () => expect(dgn((b) => ({ ...b, on: false })).galat).toContain('Pilih minimal satu'))
})

describe('atur sendiri', () => {
  const k = kerjaAwal(bahanAwal(2))
  it('kosong tidak dianggap memenuhi', () => expect(hitung({ ...k, mode: 'manual' }).memenuhi).toBe(false))
  it('melewati batas bahan disebutkan', () => {
    const h = hitung({ ...k, mode: 'manual', kg: { jagung: 90, sbm: 10 } })
    expect(jumlah(h.pct)).toBeCloseTo(100)
    expect(h.memenuhi).toBe(false)
    expect(h.pesan).toContain('Jagung giling (maks 70%)')
    expect(h.pesan).toContain('kalsium')
  })
  it('kelebihan disebut berlebih', () =>
    expect(hitung({ ...k, mode: 'manual', kg: { jagung: 60, kapur: 40 } }).pesan).toContain('Berlebih: kalsium'))
  it('mengganti berat sekali campur mengalikan semua kg, perbandingannya tetap', () => {
    const awal = { ...k, mode: 'manual' as const, kg: { jagung: 45.08, sbm: 21, met: 0.05 } }
    // Seperti mengetik "250" huruf demi huruf, setelah kotaknya dikosongkan
    const jadi = [0, 2, 25, 250].reduce(ubahCampuran, awal)
    const a = hitung(awal)
    const b = hitung(jadi)
    expect(b.total).toBeCloseTo(250, 9)
    expect(jadi.batch).toBe(250)
    b.pct.forEach((p, i) => expect(p).toBeCloseTo(a.pct[i], 9))
    expect(b.rp).toBeCloseTo(a.rp, 6)
    expect(ubahCampuran(awal, 0)).toBe(awal)
    const kosong = { ...k, mode: 'manual' as const }
    expect(ubahCampuran(kosong, 100)).toBe(kosong)
    expect(ubahCampuran(k, 300)).toEqual({ ...k, batch: 300 })
  })
})

it('formula lama tetap menyebut umur dan sumber lama, termasuk bila targetnya pernah diubah', () => {
  for (const { a, f, p } of lama) {
    const k = { ...kerjaAwal(bahanAwal(p[3]), a, f), t: [...p[1]], acuan: undefined }
    for (const x of [k, { ...k, t: k.t.map((v, i) => (i === 0 ? v + 0.7 : v)) }]) {
      expect(acuanLama(x)).toBe(true)
      expect(faseUntuk(x)).toEqual(p)
      expect(judul(x)).toContain(p[0])
      expect(hitung(x).tinggiKalsium).toBe(p[1][3] >= 2)
    }
  }
  for (const { a, f, p } of semua) {
    const k = kerjaAwal(bahanAwal(p[3]), a, f)
    expect(faseUntuk(k)).toEqual(p)
    expect(acuanLama({ ...k, t: [1, ...k.t.slice(1)] })).toBe(false)
  }
})

it('formula acuan versi 2 tetap terbaca: hanya starter ayam kampung yang dianggap lama', () => {
  for (const { a, f, p } of semua) {
    const k = { ...kerjaAwal(bahanAwal(p[3]), a, f), acuan: 2 }
    const starter = a === 'kub' && f === 0
    if (starter) k.t = [...STARTER_KUB1[1]]
    for (const x of [k, { ...k, t: [k.t[0] + 1, ...k.t.slice(1, 5), .39, ...k.t.slice(6)] }]) {
      expect(acuanLama(x)).toBe(starter)
      expect(faseUntuk(x)).toEqual(starter ? STARTER_KUB1 : p)
    }
  }
})

it('target acuan umum ditandai belum terverifikasi', () => {
  expect(belumTerverifikasi(LAMA.petelur.f[0])).toHaveLength(7)
  expect(belumTerverifikasi(LAMA.petelur.f[2])).toEqual(['em', 'p', 'lys', 'met'])
  for (const p of T.petelur.f) expect(belumTerverifikasi(p)).toEqual(['p'])
  for (const x of [...semua, ...lama]) expect(belumTerverifikasi(x.p).length > 0).toBe(/acuan umum/i.test(x.p[4]))
})

describe('bahan bawaan baru untuk data lama', () => {
  const lama = () => bahanAwal(2).filter((b) => b.id !== 'konsbr').map((b) => (b.id === 'kons' ? { ...b, rp: 9000, contoh: true, v: [33, 2100, 6, 11, 1.2, 1.9, .85] } : b))
  it('menambah konsentrat pedaging tanpa memakainya dan memperbarui konsentrat petelur yang tidak dipakai', () => {
    const b = lengkapi(lama(), 2)
    expect(b.map((x) => x.id)).toEqual(bahanAwal(2).map((x) => x.id))
    expect(b.find((x) => x.id === 'konsbr')).toMatchObject({ on: false, rp: 0, contoh: false, max: 0 })
    expect(b.find((x) => x.id === 'kons')).toMatchObject({ rp: 0, v: [30, 1800, 9, 10.5, .6, 1.7, .8] })
  })
  it('tidak mengubah konsentrat yang sedang dipakai atau yang harganya sudah diisi', () => {
    const dipakai = lama().map((x) => (x.id === 'kons' ? { ...x, on: true } : x))
    expect(lengkapi(dipakai, 2).find((x) => x.id === 'kons')).toMatchObject({ rp: 9000, v: [33, 2100, 6, 11, 1.2, 1.9, .85] })
    const berharga = lama().map((x) => (x.id === 'kons' ? { ...x, rp: 8700, contoh: false } : x))
    expect(lengkapi(berharga, 2).find((x) => x.id === 'kons')!.rp).toBe(8700)
  })
})
