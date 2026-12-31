import { useEffect, useId, useRef, useState, type ReactNode } from 'react'
import { bacaAngka, tulisAngka } from '../lib/format'
import { Logo } from './Logo'

interface AngkaProps {
  nilai: number; onUbah: (x: number) => void; label: string
  /** Tampilkan label di atas kotak. Bila tidak, label hanya dibacakan. */
  tampilLabel?: boolean
  /** Isian bernilai besar: titik dibaca sebagai pemisah ribuan */
  ribuan?: boolean
  className?: string
  /** Tulisan kecil di dalam kotak, sebelum angka */
  awalan?: string
  /** Kotak besar di dasbor, dengan label di dalamnya */
  ubin?: boolean
}
/** Kotak angka yang menerima koma maupun titik desimal. */
export function Angka({ nilai, onUbah, label, tampilLabel = true, ribuan = false, className = '', awalan, ubin = false }: AngkaProps) {
  const [ketik, setKetik] = useState<string | null>(null)
  const id = useId()
  const salah = ketik !== null && bacaAngka(ketik, ribuan) === null
  return (
    <div className={`${ubin ? 'ubin' : 'relative min-w-0'} ${className}`}>
      {awalan && <span aria-hidden="true" className="pointer-events-none absolute top-3 left-3 text-soft">{awalan}</span>}
      {tampilLabel && <label htmlFor={id} className={ubin ? 'block' : 'block text-sm font-medium'}>{label}</label>}
      <input
        id={id} className={ubin ? '' : `kotak ${tampilLabel ? '' : 'mt-0 text-right'} ${salah ? 'border-red' : ''}`} type="text" inputMode="decimal" autoComplete="off"
        aria-label={tampilLabel ? undefined : label} aria-invalid={salah} aria-describedby={salah ? id + 's' : undefined}
        value={ketik ?? tulisAngka(nilai, ribuan)}
        onFocus={(e) => { setKetik(tulisAngka(nilai, ribuan)); e.target.select() }}
        onBlur={() => setKetik(null)}
        onChange={(e) => {
          setKetik(e.target.value)
          const x = bacaAngka(e.target.value, ribuan)
          if (x !== null) onUbah(x)
        }}
      />
      {salah && <span id={id + 's'} className="block text-sm text-red">Isi dengan angka.</span>}
    </div>
  )
}

export function Dialog({ judul, onTutup, children }: { judul: string; onTutup: () => void; children: ReactNode }) {
  const ref = useRef<HTMLDialogElement>(null)
  const id = useId()
  useEffect(() => {
    const d = ref.current
    if (d && !d.open) d.showModal()
  }, [])
  return (
    <dialog ref={ref} aria-labelledby={id} onCancel={(e) => { e.preventDefault(); onTutup() }}
      className="w-[min(92vw,460px)] rounded-2xl border border-line bg-field p-5 text-ink shadow-2xl md:p-6">
      <h2 id={id} className="mb-3">{judul}</h2>
      {children}
    </dialog>
  )
}

export function Yakin({ judul, isi, ya, onYa, onTutup }: { judul: string; isi: ReactNode; ya: string; onYa: () => void; onTutup: () => void }) {
  return (
    <Dialog judul={judul} onTutup={onTutup}>
      <div className="mb-4">{isi}</div>
      <div className="flex flex-wrap gap-2">
        <button className="tombol" onClick={onTutup}>Batal</button>
        <button className="tombol utama" onClick={onYa}>{ya}</button>
      </div>
    </Dialog>
  )
}

export function Nama({ judul, awal, onSimpan, onTutup }: { judul: string; awal: string; onSimpan: (n: string) => void; onTutup: () => void }) {
  const [n, setN] = useState(awal)
  return (
    <Dialog judul={judul} onTutup={onTutup}>
      <form onSubmit={(e) => { e.preventDefault(); if (n.trim()) onSimpan(n.trim()) }}>
        <label className="mb-4 block text-sm font-medium">Nama formula
          <input className="kotak" value={n} maxLength={60} autoFocus onChange={(e) => setN(e.target.value)} />
        </label>
        <div className="flex flex-wrap gap-2">
          <button type="button" className="tombol" onClick={onTutup}>Batal</button>
          <button className="tombol utama" disabled={!n.trim()}>Simpan</button>
        </div>
      </form>
    </Dialog>
  )
}

export const TandaContoh = () => <span className="tanda">harga contoh</span>
export const TandaRagu = () => <span className="tanda">belum terverifikasi</span>
export const Judul = ({ children, kembali }: { children: ReactNode; kembali?: () => void }) => (
  <header>
    <div className="lebar flex min-h-16 items-center gap-2 pt-4 md:pt-8">
      {kembali && (
        <button className="-ml-3 inline-flex size-11 shrink-0 cursor-pointer items-center justify-center rounded-lg" aria-label="Kembali" onClick={kembali}>
          <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="M15 5l-7 7 7 7" /></svg>
        </button>
      )}
      <h1>{children}</h1>
    </div>
  </header>
)
/** Kepala halaman utama dan menu samping: lambang dan nama. */
export const Merek = ({ children }: { children: ReactNode }) => (
  <><Logo className="h-10 w-[35px] shrink-0 text-merek" /><div className="min-w-0">{children}</div></>
)
/** Tanda centang untuk keadaan yang sudah baik */
export const Centang = () => (
  <svg className="mt-px shrink-0" width="22" height="22" viewBox="0 0 24 24" fill="none" aria-hidden="true"><circle cx="12" cy="12" r="10" className="fill-ok" /><path d="M7.5 12.5l3 3 6-6.5" className="stroke-field" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" /></svg>
)
