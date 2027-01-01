import { MINGGU, T, type Bahan, VERSI_ACUAN } from '../mesin/data'
import type { Kerja } from '../mesin/hitung'
import { db, mejaAwal, type CatatanHarga, type Formula, type Meja, type Tema } from './db'

export interface Cadangan {
  aplikasi: 'takar-ransum'; versi: 1; dibuat: string
  formula: Formula[]; harga: CatatanHarga[]; meja: Meja; tema: Tema
}

export async function buatCadangan(): Promise<Cadangan> {
  return db.transaction('r', db.formula, db.harga, db.lain, async () => ({
    aplikasi: 'takar-ransum' as const, versi: 1 as const, dibuat: new Date().toISOString(),
    formula: await db.formula.toArray(), harga: await db.harga.toArray(),
    meja: ((await db.lain.get('meja'))?.nilai as Meja) ?? mejaAwal(),
    tema: ((await db.lain.get('tema'))?.nilai as Tema) ?? 'gelap',
  }))
}

type Objek = Record<string, unknown>
const salah = (apa: string): never => { throw new Error(`Isi file cadangan rusak: ${apa}.`) }
const obj = (x: unknown, apa: string): Objek => (x && typeof x === 'object' && !Array.isArray(x) ? (x as Objek) : salah(apa))
const teks = (x: unknown, apa: string, maks = 2000): string => (typeof x === 'string' && x.length <= maks ? x : salah(apa))
const angka = (x: unknown, apa: string): number => (typeof x === 'number' && Number.isFinite(x) && x >= 0 ? x : salah(apa))
const daftar = (x: unknown, apa: string): unknown[] => (Array.isArray(x) ? x : salah(apa))
const waktu = (x: unknown, apa: string): string => { const s = teks(x, apa, 40); return Number.isNaN(Date.parse(s)) ? salah(apa) : s }

function bacaBahan(x: unknown): Bahan {
  const b = obj(x, 'bahan')
  const n = teks(b.n, 'nama bahan', 100)
  const v = daftar(b.v, `nutrisi ${n}`).map((y) => angka(y, `nutrisi ${n}`))
  if (v.length !== 7) salah(`nutrisi ${n}`)
  const c = teks(b.c, `warna ${n}`, 9)
  return {
    id: teks(b.id, `kode ${n}`, 100), n, v, rp: angka(b.rp, `harga ${n}`), max: angka(b.max, `batas ${n}`), min: angka(b.min, `batas ${n}`),
    on: b.on === true, c: /^#[0-9a-f]{6}$/i.test(c) ? c : '#7a8f3c', note: teks(b.note, `catatan ${n}`), contoh: b.contoh === true,
    ...(b.own === true ? { own: true } : {}),
  }
}
function bacaKerja(x: unknown): Kerja {
  const k = obj(x, 'formula')
  const a = teks(k.a, 'jenis ternak', 20) as Kerja['a']
  if (!Object.hasOwn(T, a)) salah('jenis ternak')
  const f = angka(k.f, 'fase')
  if (!T[a].f[f]) salah('fase')
  if (k.minggu !== undefined && !MINGGU[a]?.[f]?.some(([m]) => m === k.minggu)) salah('minggu umur')
  const t = daftar(k.t, 'target').map((y) => angka(y, 'target'))
  if (t.length !== 8) salah('target')
  const b = daftar(k.b, 'bahan').map(bacaBahan)
  if (new Set(b.map((y) => y.id)).size !== b.length) salah('bahan ganda')
  return {
    a, f, t, b, ekor: angka(k.ekor, 'jumlah ternak'), gram: angka(k.gram, 'jumlah makan'), batch: angka(k.batch, 'jumlah campur'),
    ...(k.strain === undefined ? {} : { strain: teks(k.strain, 'nama strain', 40) }),
    ...(k.strainSendiri === true ? { strainSendiri: true } : {}),
    ...(k.acuan === 2 || k.acuan === VERSI_ACUAN ? { acuan: k.acuan } : {}),
    ...(k.minggu === undefined ? {} : { minggu: angka(k.minggu, 'minggu umur') }),
    mode: k.mode === 'manual' ? 'manual' : 'auto',
    ...(k.kgSaran === true ? { kgSaran: true } : {}),
    kg: Object.fromEntries(Object.entries(obj(k.kg, 'takaran')).map(([i, y]) => [i, angka(y, 'takaran')])),
  }
}

/** Periksa seluruh isi file sebelum menyentuh data yang ada. Melempar Error berbahasa Indonesia bila tidak sah. */
export function bacaCadangan(isi: string): Cadangan {
  let mentah: unknown
  try { mentah = JSON.parse(isi) } catch { throw new Error('File ini bukan file cadangan yang benar.') }
  const c = mentah && typeof mentah === 'object' ? (mentah as Objek) : {}
  if (c.aplikasi !== 'takar-ransum') throw new Error('File ini bukan cadangan Takar Ransum.')
  if (c.versi !== 1) throw new Error('File cadangan dibuat oleh versi aplikasi yang lebih baru. Perbarui aplikasi dulu.')
  const formula = daftar(c.formula, 'daftar formula').map((x): Formula => {
    const f = obj(x, 'formula')
    return { id: angka(f.id, 'nomor formula'), nama: teks(f.nama, 'nama formula', 200), dibuat: waktu(f.dibuat, 'tanggal'), diubah: waktu(f.diubah, 'tanggal'), isi: bacaKerja(f.isi) }
  })
  if (new Set(formula.map((f) => f.id)).size !== formula.length || formula.some((f) => !Number.isInteger(f.id) || !f.id)) salah('nomor formula')
  const harga = daftar(c.harga, 'riwayat harga').map((x): CatatanHarga => {
    const h = obj(x, 'riwayat harga')
    const tgl = waktu(h.tanggal, 'tanggal harga')
    if (!/^\d{4}-\d\d-\d\d$/.test(tgl)) salah('tanggal harga')
    return { bahanId: teks(h.bahanId, 'kode bahan', 100), tanggal: tgl, nama: teks(h.nama, 'nama bahan', 100), rp: angka(h.rp, 'harga') }
  })
  const m = obj(c.meja, 'pekerjaan terakhir')
  const formulaId = formula.some((f) => f.id === m.formulaId) ? (m.formulaId as number) : null
  return {
    aplikasi: 'takar-ransum', versi: 1, dibuat: waktu(c.dibuat, 'tanggal'), formula, harga,
    meja: { kerja: bacaKerja(m.kerja), formulaId, kotor: m.kotor === true },
    tema: c.tema === 'terang' || c.tema === 'ikut' ? c.tema : 'gelap',
  }
}

/** Ganti semua data dalam satu transaksi: berhasil seluruhnya atau tidak sama sekali. */
export async function pulihkan(c: Cadangan) {
  await db.transaction('rw', db.formula, db.harga, db.lain, async () => {
    await Promise.all([db.formula.clear(), db.harga.clear(), db.lain.clear()])
    await db.formula.bulkAdd(c.formula)
    await db.harga.bulkPut(c.harga)
    await db.lain.bulkPut([{ kunci: 'meja', nilai: c.meja }, { kunci: 'tema', nilai: c.tema }])
  })
}
