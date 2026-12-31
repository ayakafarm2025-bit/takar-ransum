import { readFileSync } from 'node:fs'
import type { BarisBahan, Bahan, Ternak } from '../../src/mesin/data'

// Jalankan bagian CORE versi 1 langsung dari berkas aslinya sebagai pembanding.
const html = readFileSync(new URL('../acuan/takar-ransum-v1.html', import.meta.url), 'utf8')
const inti = html.split('/*CORE*/')[1].split('/*END*/')[0]
type Bahan1 = Omit<Bahan, 'contoh'>
export const v1 = new Function(inti + ';return{T,B0,NK,NN,fresh,solve,calc,check}')() as {
  T: Record<string, Ternak>; B0: BarisBahan[]; NK: string[]; NN: Record<string, [string, string]>
  fresh: (k: number) => Bahan1[]
  solve: (i: Bahan1[], t: number[]) => number[]
  calc: (i: Bahan1[], p: number[]) => { sum: number; v: number[]; rp: number }
  check: (v: number[], t: number[]) => [boolean, number, number][]
}
/** Pembulatan yang dipakai tampilan versi 1 */
export function tampil1(on: Bahan1[], t: number[]) {
  const pct = v1.solve(on, t).map((x) => Math.round(x * 100) / 100)
  const s = pct.reduce((a, b) => a + b, 0)
  if (Math.abs(s - 100) < 0.2) pct[pct.indexOf(Math.max(...pct))] += 100 - s
  return { pct, ...v1.calc(on, pct) }
}
