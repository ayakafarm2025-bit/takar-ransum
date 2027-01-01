import type { Bahan } from './data'
import { hitung, LETAK, type Hasil, type Kerja, type NilaiNutrisi } from './hitung'
import { desimal } from './ringkas'

/** Letak target yang dilanggar nutrisi ini. */
export const letakGagal = (n: NilaiNutrisi) => LETAK[n.k][n.ket === 'kurang' ? 0 : LETAK[n.k].length - 1]
const gagal = (h: Hasil) => h.nutrisi.filter((n) => !n.ok)
/** Dibulatkan ke arah yang pasti tercapai: minimal turun, maksimal naik. */
const aman = (n: NilaiNutrisi, ket = n.ket) => {
  const d = 10 ** desimal(n.k)
  return ket === 'kurang' ? Math.floor(n.nilai * d + 1e-6) / d : Math.ceil(n.nilai * d - 1e-6) / d
}

/**
 * Target yang bisa dicapai dengan bahan yang dicentang, sedekat mungkin dengan permintaan `k.t`. Hasilnya selalu sudah dicoba.
 * Target yang gagal diganti dengan isi campuran terdekat. Bila yang gagal hanya satu, angkanya lalu dicari sampai
 * ujungnya, karena campuran terdekat kadang berhenti sedikit sebelum batas yang sebenarnya.
 */
export function targetTercapai(k: Kerja, h: Hasil): { t: number[]; rp: number } | null {
  if (h.galat) return null
  const coba = (t: number[]) => hitung({ ...k, mode: 'auto', t })
  let t = k.t
  let x = h
  for (let i = 0; i < 6 && !x.memenuhi; i++) {
    const g = gagal(x)
    t = t.map((v, j) => { const n = g.find((y) => letakGagal(y) === j); return n ? aman(n) : v })
    x = coba(t)
  }
  if (!x.memenuhi) return null
  const g = gagal(h)
  if (g.length === 1) {
    const i = letakGagal(g[0])
    const ganti = (v: number) => t.map((y, j) => (j === i ? v : y))
    let bisa = t[i]
    let tidak = k.t[i]
    let ujung = x
    const halus = 0.5 / 10 ** desimal(g[0].k) // setengah angka terakhir yang ditampilkan
    while (Math.abs(tidak - bisa) > halus) {
      const tengah = (bisa + tidak) / 2
      const y = coba(ganti(tengah))
      if (y.memenuhi) { bisa = tengah; ujung = y } else tidak = tengah
    }
    const akhir = ganti(aman(ujung.nutrisi.find((n) => n.k === g[0].k)!, g[0].ket))
    const y = coba(akhir)
    if (y.memenuhi) return { t: akhir, rp: y.rp }
  }
  return { t, rp: x.rp }
}

/** Bahan yang belum dicentang, tetapi bila ditambahkan membuat semua target tercapai. Termurah dulu. Bahan tanpa harga dilewati, karena akan tampak gratis. */
export function bahanPenolong(k: Kerja, banyak = 2): { b: Bahan; rp: number }[] {
  return k.b
    .filter((b) => !b.on && b.rp > 0 && b.max > 0)
    .flatMap((b) => {
      const h = hitung({ ...k, mode: 'auto', b: k.b.map((x) => (x === b ? { ...x, on: true } : x)) })
      return h.memenuhi ? [{ b, rp: h.rp }] : []
    })
    .sort((x, y) => x.rp - y.rp)
    .slice(0, banyak)
}
