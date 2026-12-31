import Dexie, { type Table } from 'dexie'
import { hariIni } from '../lib/format'
import { bahanAwal, faseUntuk, lengkapi, type Bahan } from '../mesin/data'
import { kerjaAwal, type Kerja } from '../mesin/hitung'

export interface Formula { id?: number; nama: string; dibuat: string; diubah: string; isi: Kerja }
/** Satu harga per bahan per tanggal. Mengetik ulang pada hari yang sama menggantikan yang lama. */
export interface CatatanHarga { bahanId: string; tanggal: string; nama: string; rp: number }
export type Tema = 'ikut' | 'terang' | 'gelap'
/** Pekerjaan yang sedang terbuka di halaman Hitung */
export interface Meja { kerja: Kerja; formulaId: number | null; kotor: boolean }

class BasisData extends Dexie {
  formula!: Table<Formula, number>
  harga!: Table<CatatanHarga, [string, string]>
  lain!: Table<{ kunci: string; nilai: unknown }, string>
  constructor() {
    super('takar-ransum')
    this.version(1).stores({ formula: '++id, nama, diubah', harga: '[bahanId+tanggal], bahanId', lain: 'kunci' })
  }
}
export const db = new BasisData()

export const mejaAwal = (): Meja => ({ kerja: kerjaAwal(bahanAwal(2)), formulaId: null, kotor: false })
export const simpanMeja = (m: Meja) => db.lain.put({ kunci: 'meja', nilai: m })
/** Daftar bahan yang disimpan versi lama belum punya bahan bawaan yang baru. */
export const lengkapiKerja = (k: Kerja): Kerja => ({ ...k, b: lengkapi(k.b, faseUntuk(k)[3]) })
export const simpanTema = (t: Tema) => db.lain.put({ kunci: 'tema', nilai: t })
export async function muat(): Promise<{ meja: Meja; tema: Tema }> {
  const [m, t] = await Promise.all([db.lain.get('meja'), db.lain.get('tema')])
  const meja = (m?.nilai as Meja) ?? mejaAwal()
  return { meja: { ...meja, kerja: lengkapiKerja(meja.kerja) }, tema: (t?.nilai as Tema) ?? 'gelap' }
}

export async function catatHarga(b: Pick<Bahan, 'id' | 'n'>, rp: number) {
  if (rp > 0) await db.harga.put({ bahanId: b.id, tanggal: hariIni(), nama: b.n, rp })
}
export const riwayat = (bahanId: string) =>
  db.harga.where('bahanId').equals(bahanId).toArray().then((x) => x.sort((a, b) => b.tanggal.localeCompare(a.tanggal)))
/** Harga paling baru untuk setiap bahan */
export function terbaru(semua: CatatanHarga[]): Record<string, number> {
  const h: Record<string, number> = {}
  for (const x of [...semua].sort((a, b) => a.tanggal.localeCompare(b.tanggal))) h[x.bahanId] = x.rp
  return h
}

export async function tambahFormula(nama: string, isi: Kerja) {
  // Minta peramban tidak membuang data saat memori HP penuh
  void navigator.storage?.persist?.().catch(() => false)
  const kini = new Date().toISOString()
  return db.formula.add({ nama, dibuat: kini, diubah: kini, isi })
}
export async function gandakanFormula(f: Formula) {
  const ada = new Set((await db.formula.toArray()).map((x) => x.nama))
  let nama = `${f.nama} (salinan)`
  for (let i = 2; ada.has(nama); i++) nama = `${f.nama} (salinan ${i})`
  return tambahFormula(nama, structuredClone(f.isi))
}
