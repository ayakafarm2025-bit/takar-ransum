import { berat, nf, rupiah } from '../lib/format'
import { namaFase, NK, NN, T } from './data'
import { calc, type Hasil, type Kerja, type NilaiNutrisi } from './hitung'
import { catatanTernak } from './strain'

export const LARANGAN_KALSIUM = 'Jangan diberikan ke ternak muda atau pedaging.'
export const PERINGATAN_KALSIUM = `Pakan fase prelayer dan bertelur tinggi kalsium. ${LARANGAN_KALSIUM}`
export const desimal = (k: (typeof NK)[number]) => (k === 'em' ? 0 : k === 'pk' || k === 'sk' ? 1 : 2)
/** Selisih dari batas yang dilanggar beserta satuannya, misalnya "1,5%". Kosong bila cukup atau batasnya tidak diatur. */
export function teksSelisih(n: NilaiNutrisi): string {
  const batas = n.ket === 'kurang' ? n.lo : n.ket === 'berlebih' ? n.hi : 0
  if (!batas) return ''
  const d = desimal(n.k)
  const x = Math.abs(n.nilai - batas)
  return nf(x, +x.toFixed(d) === 0 ? d + 1 : d) + (n.k === 'em' ? ' ' : '') + NN[n.k][1]
}
/**
 * Letak nilai pada garis 0–100: batas minimum selalu di 30 dan maksimum di 70, jadi daerah aman semua nutrisi sejajar.
 * Nilai yang cukup tidak pernah keluar dari daerah aman, dan yang tidak cukup selalu tampak di luarnya.
 */
export function letakNilai({ lo, hi, nilai, ok, ket }: NilaiNutrisi): number {
  if (!ok && !(ket === 'kurang' ? lo : hi)) return 50
  const x = lo && hi ? (hi > lo ? 30 + ((nilai - lo) / (hi - lo)) * 40 : 50) : lo ? 30 + (nilai / lo - 1) * 100 : hi ? 70 + (nilai / hi - 1) * 100 : 50
  if (ok) return Math.min(hi ? 70 : 97, Math.max(lo ? 30 : 3, x))
  return ket === 'kurang' ? Math.max(3, Math.min(24, x)) : Math.min(97, Math.max(76, x))
}
export const judul = (k: Kerja) => `${T[k.a].n}${k.strain?.trim() ? ` (${k.strain.trim()})` : ''}, ${namaFase(k)}`
export const adaHargaContoh = (h: Hasil) => h.on.some((b, i) => b.contoh && h.pct[i] > 0.0004)

export interface BarisBelanja { id: string; n: string; kg: number; rp: number; contoh: boolean }
/** Bahan yang harus dibeli untuk sejumlah kg pakan. */
export function daftarBelanja(h: Hasil, kg: number): BarisBelanja[] {
  if (h.galat || !(kg > 0)) return []
  return h.on
    .map((b, i) => ({ id: b.id, n: b.n, kg: (h.pct[i] / 100) * kg, rp: (h.pct[i] / 100) * kg * b.rp, contoh: b.contoh }))
    .filter((x) => x.kg / kg > 0.000004)
    .sort((a, b) => b.kg - a.kg)
}

/** Biaya per kg dengan susunan tetap, tetapi memakai harga terbaru bila ada. */
export const biayaDengan = (h: Hasil, terbaru: Record<string, number>) =>
  h.galat ? 0 : calc(h.on.map((b) => ({ ...b, rp: terbaru[b.id] ?? b.rp })), h.pct).rp

export function teksFormula(k: Kerja, h: Hasil, nama?: string) {
  const n = h.nutrisi
  const isi = h.on.flatMap((b, i) => (h.pct[i] > 0.0004 ? [`- ${b.n}: ${berat((h.pct[i] * h.total) / 100)}`] : []))
  const ragu = n.filter((x) => x.belumVerifikasi).map((x) => NN[x.k][0].toLowerCase())
  return [
    `*Ransum ${T[k.a].n}* (${namaFase(k)})`,
    ...(k.strain?.trim() ? [`Jenis: ${k.strain.trim()}`] : []),
    ...(nama ? [nama] : []),
    `${nf(h.total, 1)} kg`, '', ...isi, '',
    `Protein ${nf(n[0].nilai, 1)}%, energi ${nf(n[1].nilai)} kkal/kg, kalsium ${nf(n[3].nilai, 2)}%`,
    `Biaya ${rupiah(h.rp)}/kg${adaHargaContoh(h) ? ' (sebagian memakai harga contoh)' : ''}`,
    h.pesan,
    ...(ragu.length ? [`Target acuan umum, belum terverifikasi: ${ragu.join(', ')}.`] : []),
    ...[catatanTernak(k)].filter((x) => x !== null),
    ...(h.tinggiKalsium ? [`PERINGATAN: ${PERINGATAN_KALSIUM}`] : []),
  ].join('\n')
}

export function teksBelanja(judulFormula: string, kg: number, baris: BarisBelanja[]) {
  return [
    '*Daftar belanja pakan*', judulFormula, `Untuk ${nf(kg, 1)} kg pakan`, '',
    ...baris.map((b) => `- ${b.n}: ${berat(b.kg)} (${rupiah(b.rp)}${b.contoh ? ', harga contoh' : ''})`), '',
    `Total ${rupiah(baris.reduce((a, b) => a + b.rp, 0))}`,
  ].join('\n')
}
