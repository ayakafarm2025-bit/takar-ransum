import { describe, expect, it } from 'vitest'
import { bahanAwal, T, type Bahan, type JenisTernak, type KolomBatas } from '../../src/mesin/data'
import { hitung, kerjaAwal, type Kerja } from '../../src/mesin/hitung'
import { bahanPenolong, letakGagal, targetTercapai } from '../../src/mesin/saran'

const kub = (ganti: Record<number, number>, b: Bahan[] = bahanAwal(2)): Kerja => {
  const k = kerjaAwal(b, 'kub', 2)
  return { ...k, t: k.t.map((v, i) => ganti[i] ?? v) }
}

describe('saran saat target tidak bisa dicapai', () => {
  const k = kub({ 0: 21, 1: 3000 })
  const h = hitung(k)

  it('menurunkan hanya target yang gagal, ke angka tertinggi yang bisa dicapai', () => {
    expect(h.nutrisi.filter((n) => !n.ok).map((n) => n.k)).toEqual(['em'])
    const s = targetTercapai(k, h)!
    expect(s.t).toEqual(k.t.map((v, i) => (i === 1 ? 2974 : v)))
    expect(Math.round(s.rp)).toBe(7793)
    expect(hitung({ ...k, t: s.t.map((v, i) => (i === 1 ? 2990 : v)) }).memenuhi).toBe(false)
  })

  it('menawarkan bahan yang belum dicentang, termurah dulu, lengkap dengan harga pakannya', () => {
    const s = bahanPenolong(k)
    expect(s.map((x) => [x.b.id, Math.round(x.rp)])).toEqual([['mbm', 7618], ['keong', 7668]])
    for (const { b } of s) expect(hitung({ ...k, b: k.b.map((x) => (x.id === b.id ? { ...x, on: true } : x)) }).memenuhi).toBe(true)
  })

  it('tidak menawarkan bahan yang harganya kosong atau batasnya nol', () => {
    const b = k.b.map((x) => (x.id === 'mbm' ? { ...x, rp: 0 } : x.id === 'keong' ? { ...x, max: 0 } : x))
    expect(bahanPenolong({ ...k, b })).toEqual([])
  })

  it('serat dan kalsium yang berlebih dinaikkan, bukan diturunkan', () => {
    const serat = kub({ 2: 3.5 })
    const s = targetTercapai(serat, hitung(serat))!
    expect(s.t[2]).toBeGreaterThan(3.5)
    const kapurSaja = kub({ 3: 0.5, 4: 0.6 }, bahanAwal(2).map((b) => (b.id === 'kapur' ? { ...b, min: 5 } : b)))
    const c = targetTercapai(kapurSaja, hitung(kapurSaja))!
    expect(c.t[3]).toBe(0.5)
    expect(c.t[4]).toBeGreaterThan(0.6)
  })

  it('tidak memberi saran bila campurannya sendiri mustahil', () => {
    const x = kub({}, bahanAwal(2).map((b) => ({ ...b, on: b.id === 'jagung' })))
    expect(hitung(x).galat).not.toBeNull()
    expect(targetTercapai(x, hitung(x))).toBeNull()
  })

  it('untuk banyak target acak: hasilnya selalu tercapai, arahnya benar, dan tidak bisa lebih dekat lagi', () => {
    let s = 7
    const acak = () => (s = (s * 16807) % 2147483647) / 2147483647
    const fase = (Object.keys(T) as JenisTernak[]).flatMap((a) => T[a].f.map((x, f) => ({ a, f, kolom: x[3] as KolomBatas })))
    let satu = 0
    let banyak = 0
    for (let i = 0; i < 700; i++) {
      const { a, f, kolom } = fase[i % fase.length]
      const b = bahanAwal(kolom).map((x) => ({ ...x, on: acak() < 0.25 ? !x.on : x.on }))
      const awal = kerjaAwal(b, a, f)
      const t = awal.t.map((v) => +(v * (acak() < 0.5 ? 1 : 0.8 + acak() * 0.7)).toFixed(v > 100 ? 0 : 2))
      if (t[4] < t[3]) t[4] = t[3] + 0.5
      const x = { ...awal, t }
      const r = hitung(x)
      if (r.galat || r.memenuhi) continue
      const gagal = r.nutrisi.filter((n) => !n.ok)
      const hasil = targetTercapai(x, r)
      expect(hasil, `${a} ${f} ${t}`).not.toBeNull()
      expect(hitung({ ...x, t: hasil!.t }).memenuhi, `${a} ${f} ${t}`).toBe(true)
      hasil!.t.forEach((v, j) => (j === 2 || j === 4 ? expect(v).toBeGreaterThanOrEqual(t[j]) : expect(v).toBeLessThanOrEqual(t[j])))
      if (gagal.length > 1) { banyak++; continue }
      satu++
      // 2,5% lebih dekat ke permintaan harus gagal (melewati kelonggaran pemeriksaan dan pembulatan), kecuali itu permintaannya sendiri
      const j = letakGagal(gagal[0])
      const ketat = hasil!.t[j] * (gagal[0].ket === 'kurang' ? 1.025 : 0.975) + (gagal[0].ket === 'kurang' ? 0.01 : -0.01)
      if (gagal[0].ket === 'kurang' ? ketat < t[j] : ketat > t[j]) expect(hitung({ ...x, t: hasil!.t.map((v, q) => (q === j ? ketat : v)) }).memenuhi, `${a} ${f} ${gagal[0].k} ${t}`).toBe(false)
    }
    expect(satu).toBeGreaterThan(80)
    expect(banyak).toBeGreaterThan(80)
  })
})
