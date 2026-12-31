import { useLiveQuery } from 'dexie-react-hooks'
import { useMemo } from 'react'
import { ringkas } from '../lib/format'
import { hitung, type Hasil, type Kerja } from '../mesin/hitung'
import { judul } from '../mesin/ringkas'
import { db } from '../simpan/db'
import { useAplikasi } from './konteks'

export interface Pilihan { kunci: string; nama: string; kerja: Kerja; hasil: Hasil }
/** Campuran yang sedang dibuka ditambah semua formula tersimpan. */
export function usePilihan(): Pilihan[] {
  const { kerja, hasil } = useAplikasi()
  const f = useLiveQuery(() => db.formula.orderBy('nama').toArray(), [])
  const tersimpan = useMemo(() => (f ?? []).map((x) => ({ kunci: String(x.id), nama: x.nama, kerja: x.isi, hasil: hitung(x.isi, ringkas) })), [f])
  return [{ kunci: 'kini', nama: `Sedang dibuka: ${judul(kerja)}`, kerja, hasil }, ...tersimpan]
}
