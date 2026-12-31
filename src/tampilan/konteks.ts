import { createContext, useContext, type ReactNode } from 'react'
import type { Bahan } from '../mesin/data'
import type { Hasil, Kerja } from '../mesin/hitung'
import type { Meja, Tema } from '../simpan/db'

export type Halaman = 'hitung' | 'bahan' | 'formula' | 'belanja' | 'lainnya' | 'panduan' | 'bandingkan' | 'data'
export interface Aplikasi {
  meja: Meja; kerja: Kerja; hasil: Hasil
  /** Harga terbaru dari riwayat, menurut kode bahan */
  hargaBaru: Record<string, number>
  tema: Tema; setTema: (t: Tema) => void
  setMeja: (m: Meja) => void
  /** Ubah pekerjaan yang terbuka dan tandai belum disimpan */
  ubah: (f: (k: Kerja) => Kerja) => void
  ubahBahan: (id: string, isi: Partial<Bahan>) => void
  ubahHarga: (b: Bahan, rp: number) => void
  /** Periksa versi baru sekarang dan tampilkan hasilnya */
  cariVersi: () => Promise<void>
  buka: (h: Halaman) => void
  kabari: (pesan: string) => void
  cetak: (isi: ReactNode, judul: string) => void
  bagikanTeks: (teks: string) => void
}
export const Konteks = createContext<Aplikasi | null>(null)
export function useAplikasi() {
  const a = useContext(Konteks)
  if (!a) throw new Error('Konteks belum ada')
  return a
}
