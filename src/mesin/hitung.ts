import { belumTerverifikasi, faseUntuk, NK, NN, T, tinggiKalsium, VERSI_ACUAN, type Bahan, type JenisTernak, type KodeNutrisi } from './data'

type BahanHitung = Pick<Bahan, 'v' | 'rp' | 'min' | 'max'>
type Jenis = '=' | '<' | '>' | 'u'
interface Baris { a: number[]; b: number; ty: Jenis; w: number; neg: boolean; basis: number }

/**
 * Simpleks dengan kelonggaran berpenalti, dipindahkan apa adanya dari versi 1:
 * selalu memberi campuran terdekat walau target mustahil. Hasil dalam persen.
 * `bobotTotal` adalah penalti bila total bukan 100% (versi 1 selalu 1e8).
 */
export function solve(ing: BahanHitung[], t: number[], bobotTotal = 1e8): number[] {
  const n = ing.length
  const rows: Baris[] = []
  const lb = ing.map((i) => Math.min(i.min, i.max) / 100)
  const ub = ing.map((i) => Math.max(0, i.max / 100 - Math.min(i.min, i.max) / 100))
  const add = (a: number[], b: number, ty: Jenis, w: number) =>
    rows.push({ a, b: b - a.reduce((s, x, j) => s + x * lb[j], 0), ty, w, neg: false, basis: 0 })
  add(ing.map(() => 1), 1, '=', bobotTotal)
  const mn = (i: number, b: number, w = 1e6) => { if (b > 0) add(ing.map((x) => x.v[i] / b), 1, '>', w) }
  const mx = (i: number, b: number, w = 1e6) => { if (b > 0) add(ing.map((x) => x.v[i] / b), 1, '<', w) }
  mn(0, t[0]); mx(0, t[0] + 3, 1e5); mn(1, t[1]); mx(2, t[2]); mn(3, t[3]); mx(3, t[4]); mn(4, t[5]); mn(5, t[6]); mn(6, t[7])
  ub.forEach((u, j) => rows.push({ a: ing.map((_, k) => (k === j ? 1 : 0)), b: u, ty: 'u', w: 0, neg: false, basis: 0 }))

  const cols = ing.map((i) => +i.rp || 0)
  const ex: [number, number][] = []
  rows.forEach((r, i) => {
    const p = (s: number, c: number) => { ex.push([i, s]); cols.push(c); return cols.length - 1 }
    let d = 0
    let s: number
    if (r.ty === 'u') s = p(1, 0)
    else if (r.ty === '<') { s = p(1, 0); d = p(-1, r.w) }
    else if (r.ty === '>') { d = p(1, r.w); s = p(-1, 0) }
    else { d = p(1, r.w); s = p(-1, r.w) }
    r.neg = r.b < 0
    r.basis = r.ty === 'u' ? s : r.ty === '<' ? (r.neg ? d : s) : r.neg ? s : d
  })

  const N = cols.length
  const A = rows.map((r, i) => {
    const z = new Float64Array(N + 1)
    r.a.forEach((x, j) => { z[j] = x })
    ex.forEach(([k, s], j) => { if (k === i) z[n + j] = s })
    z[N] = r.b
    if (r.neg) for (let j = 0; j <= N; j++) z[j] = -z[j]
    return z
  })
  const B = rows.map((r) => r.basis)
  const z = new Float64Array(N + 1)
  for (let j = 0; j <= N; j++) {
    z[j] = j < N ? cols[j] : 0
    A.forEach((r, i) => { z[j] -= cols[B[i]] * r[j] })
  }
  for (let it = 0; it < 3000; it++) {
    let e = -1
    let m = -1e-6
    for (let j = 0; j < N; j++) if (it < 400 ? z[j] < m : e < 0 && z[j] < -1e-6) { m = z[j]; e = j }
    if (e < 0) break
    let l = -1
    let q = Infinity
    A.forEach((r, i) => {
      if (r[e] > 1e-10) {
        const x = r[N] / r[e]
        if (x < q - 1e-12 || (x <= q + 1e-12 && l >= 0 && B[i] < B[l])) { q = x; l = i }
      }
    })
    if (l < 0) break
    const P = A[l]
    const pv = P[e]
    for (let j = 0; j <= N; j++) P[j] /= pv
    A.forEach((r, i) => {
      if (i !== l && r[e]) { const f = r[e]; for (let j = 0; j <= N; j++) r[j] -= f * P[j] }
    })
    const f = z[e]
    for (let j = 0; j <= N; j++) z[j] -= f * P[j]
    B[l] = e
  }
  const x = [...lb]
  B.forEach((b, i) => { if (b < n) x[b] += A[i][N] })
  return x.map((v) => Math.max(0, v) * 100)
}

/** Nutrisi dan biaya per kg dari campuran. */
export function calc(ing: Pick<Bahan, 'v' | 'rp'>[], pct: number[]) {
  const s = pct.reduce((a, b) => a + b, 0) || 1
  const q = pct.map((x) => x / s)
  return {
    sum: s,
    v: NK.map((_, i) => ing.reduce((a, g, j) => a + g.v[i] * q[j], 0)),
    rp: ing.reduce((a, g, j) => a + (+g.rp || 0) * q[j], 0),
  }
}

/** [tercapai, batas bawah, batas atas] untuk setiap nutrisi. */
export function check(v: number[], t: number[]): [boolean, number, number][] {
  return [
    [v[0] >= t[0] * 0.997, t[0], 0], [v[1] >= t[1] * 0.997, t[1], 0], [v[2] <= t[2] * 1.003, 0, t[2]],
    [v[3] >= t[3] * 0.99 && v[3] <= t[4] * 1.01, t[3], t[4]],
    [v[4] >= t[5] * 0.99, t[5], 0], [v[5] >= t[6] * 0.99, t[6], 0], [v[6] >= t[7] * 0.99, t[7], 0],
  ]
}

const jumlah = (x: number[]) => x.reduce((a, b) => a + b, 0)
const bawah = (b: BahanHitung) => Math.min(b.min, b.max)
const EPS = 1e-9

/** Geser selisih ke bahan terbesar (seperti versi 1), tetapi tidak pernah melewati batas bahan. */
function genapkan(on: BahanHitung[], pct: number[]): number[] {
  const x = pct.map((p, i) => Math.min(on[i].max, Math.max(bawah(on[i]), p)))
  const urut = x.map((_, i) => i).sort((a, b) => x[b] - x[a] || a - b)
  for (const i of urut) {
    const sisa = 100 - jumlah(x)
    if (Math.abs(sisa) < EPS) break
    x[i] = Math.min(on[i].max, Math.max(bawah(on[i]), x[i] + sisa))
  }
  return x
}

/** Bulatkan ke 0,01%. Bila pembulatan itu sendiri merusak target, pakai ketelitian lebih halus. */
function bulatkan(on: BahanHitung[], mentah: number[], t: number[]): number[] {
  const lulus = (x: number[]) => check(calc(on as Bahan[], x).v, t).map((c) => c[0])
  const acuan = lulus(mentah)
  const gagal = (x: number[]) => lulus(x).flatMap((ok, i) => (!ok && acuan[i] ? [i] : []))
  const bulat = (d: number) => genapkan(on, mentah.map((p) => Math.round(p * d) / d))

  const dua = bulat(100)
  const g = gagal(dua)
  if (!g.length) return dua
  // Geser bahan pembawa nutrisi yang rusak sedikit demi sedikit (0,001%) ke arah hasil mentah.
  const v = calc(on as Bahan[], dua).v
  const c = check(v, t)
  let x = dua
  for (let langkah = 0; langkah < 5; langkah++) {
    x = genapkan(on, x.map((p, j) => {
      const naik = g.some((i) => v[i] < c[i][1] && on[j].v[i] > 0 && mentah[j] > p)
      const turun = g.some((i) => v[i] >= c[i][1] && on[j].v[i] > 0 && mentah[j] < p)
      return Math.round((p + (naik ? 0.001 : turun ? -0.001 : 0)) * 1000) / 1000
    }))
    if (!gagal(x).length) return x
  }
  const tiga = bulat(1000)
  return gagal(tiga).length ? genapkan(on, mentah) : tiga
}

/** Alasan mengapa total 100% mustahil, atau null bila mungkin. */
export function cekBatas(on: (BahanHitung & { n: string })[], f: (x: number) => string = String): string | null {
  if (!on.length) return 'Pilih minimal satu bahan di halaman Bahan.'
  const terbalik = on.filter((b) => b.min > b.max)
  if (terbalik.length)
    return `Batas minimum lebih besar dari maksimum pada: ${terbalik.map((b) => b.n).join(', ')}. Perbaiki batasnya di halaman Bahan.`
  const maks = jumlah(on.map((b) => b.max))
  if (maks < 100 - 1e-6)
    return `Campuran tidak bisa mencapai 100%. Batas maksimum semua bahan yang dicentang bila dijumlah hanya ${f(maks)}%. Tambah bahan atau naikkan batas maksimumnya.`
  const min = jumlah(on.map((b) => b.min))
  if (min > 100 + 1e-6)
    return `Campuran melebihi 100%. Batas minimum semua bahan yang dicentang bila dijumlah sudah ${f(min)}%. Kurangi bahan atau turunkan batas minimumnya.`
  return null
}

/** Campuran termurah: total 100% dan setiap bahan dalam batasnya. Panggil cekBatas lebih dulu. */
export function campuranOtomatis(on: Bahan[], t: number[]): number[] {
  let x = solve(on, t)
  // Bila target sangat sulit, penalti nutrisi di versi 1 bisa mengalahkan syarat total 100%.
  if (Math.abs(jumlah(x) - 100) > 1e-6) x = solve(on, t, 1e11)
  return bulatkan(on, genapkan(on, x), t)
}

export interface Kerja {
  /** Minggu umur di dalam fase, bila dipilih (lihat MINGGU) */
  minggu?: number
  a: JenisTernak; f: number; ekor: number; gram: number; batch: number
  t: number[]; b: Bahan[]; mode: 'auto' | 'manual'; kg: Record<string, number>
  /** `kg` diisi dari saran aplikasi dan belum diketik pengguna, jadi boleh diganti tanpa bertanya */
  kgSaran?: boolean
  /** Strain atau rumpun, hanya keterangan. Tidak ada pada data lama. */
  strain?: string
  /** Nama strain ditulis sendiri oleh pengguna */
  strainSendiri?: boolean
  /** Versi acuan saat target diambil. Tidak ada pada formula lama. */
  acuan?: number
}
/** Letak target tiap nutrisi di dalam `t`. Kalsium punya dua: minimal dan maksimal. */
export const LETAK: Record<KodeNutrisi, readonly number[]> = { pk: [0], em: [1], sk: [2], ca: [3, 4], p: [5], lys: [6], met: [7] }
export interface NilaiNutrisi { k: KodeNutrisi; nilai: number; ok: boolean; lo: number; hi: number; ket: 'cukup' | 'kurang' | 'berlebih'; belumVerifikasi: boolean }
export interface Hasil {
  on: Bahan[]; pct: number[]; total: number; rp: number; nutrisi: NilaiNutrisi[]
  /** Pesan bila campuran tidak bisa dibuat */
  galat: string | null
  /** Bahan di luar batas (hanya mungkin pada mode atur sendiri) */
  luarBatas: string[]
  /** Benar hanya bila campuran sah, dalam batas, dan semua target tercapai */
  memenuhi: boolean
  pesan: string
  tinggiKalsium: boolean
  perHari: number
}

export const kerjaAwal = (b: Bahan[], a: JenisTernak = 'petelur', f = 2): Kerja => ({
  a, f, ekor: 500, gram: T[a].f[f][2], batch: 100, t: [...T[a].f[f][1]], b, mode: 'auto', kg: {}, acuan: VERSI_ACUAN,
})

const kgDipakai = (k: Kerja) => k.b.filter((b) => b.on).map((b) => k.kg[b.id] || 0)

/** Mengganti berat sekali campur. Pada takaran sendiri semua kg dikalikan, jadi perbandingan bahannya tetap. */
export function ubahCampuran(k: Kerja, batch: number): Kerja {
  if (k.mode === 'auto') return { ...k, batch }
  const kali = batch / jumlah(kgDipakai(k))
  // Kotak yang sedang dikosongkan terbaca 0 dan tidak boleh menghapus takaran
  return kali > 0 && Number.isFinite(kali) ? { ...k, batch, kg: Object.fromEntries(Object.entries(k.kg).map(([id, x]) => [id, x * kali])) } : k
}

export function hitung(k: Kerja, f: (x: number) => string = String): Hasil {
  const on = k.b.filter((b) => b.on)
  const manual = k.mode === 'manual'
  const kg = kgDipakai(k)
  const total = manual ? jumlah(kg) : k.batch || 100
  let galat: string | null
  let pct: number[] = on.map(() => 0)
  if (manual) {
    galat = !on.length ? cekBatas(on) : total <= 0 ? 'Isi takaran kg minimal satu bahan.' : null
    if (!galat) pct = kg.map((x) => (x / total) * 100)
  } else {
    galat = cekBatas(on, f)
    if (!galat) pct = campuranOtomatis(on, k.t)
  }
  const r = calc(on, pct)
  const fase = faseUntuk(k)
  const asli = fase[1]
  const ragu = belumTerverifikasi(fase)
  const nutrisi = check(r.v, k.t).map(([ok, lo, hi], i): NilaiNutrisi => ({
    k: NK[i], nilai: r.v[i], ok, lo, hi,
    ket: ok ? 'cukup' : lo && r.v[i] < lo ? 'kurang' : 'berlebih',
    belumVerifikasi: ragu.includes(NK[i]) && LETAK[NK[i]].every((p) => k.t[p] === asli[p]), // target yang sudah diganti pengguna tidak ditandai
  }))
  const luarBatas = galat ? [] : on.flatMap((b, i) =>
    pct[i] > b.max + 0.005 ? [`${b.n} (maks ${f(b.max)}%)`] : pct[i] < b.min - 0.005 ? [`${b.n} (min ${f(b.min)}%)`] : [])
  const nama = (ket: string) => nutrisi.filter((n) => n.ket === ket).map((n) => NN[n.k][0].toLowerCase()).join(', ')
  const kurang = nama('kurang')
  const lebih = nama('berlebih')
  const bagian: string[] = []
  if (kurang || lebih) {
    bagian.push('Belum memenuhi target.')
    if (kurang) bagian.push(`Kurang: ${kurang}.`)
    if (lebih) bagian.push(`Berlebih: ${lebih}.`)
    bagian.push(manual ? 'Ubah takarannya.' : 'Ini campuran terdekat. Tambah pilihan bahan.')
  }
  if (luarBatas.length) bagian.push(`Di luar batas bahan: ${luarBatas.join(', ')}.`)
  const memenuhi = !galat && !bagian.length
  return {
    on, pct, total, rp: r.rp, nutrisi, galat, luarBatas, memenuhi,
    pesan: galat ?? (memenuhi ? 'Semua target nutrisi terpenuhi.' : bagian.join(' ')),
    tinggiKalsium: tinggiKalsium(fase) || k.t[3] >= 2,
    perHari: (k.ekor * k.gram) / 1000,
  }
}
