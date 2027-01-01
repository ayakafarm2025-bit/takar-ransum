import { useEffect, useId, useRef, useState, type ReactNode } from 'react'
import { bacaAngka, tulisAngka } from '../lib/format'
import { Logo } from './Logo'

/** Ikon garis dalam bidang 24×24. Warnanya mengikuti teks. */
export const Ikon = ({ d, u = 18, t = 1.8, className = '' }: { d: string; u?: number; t?: number; className?: string }) => (
  <svg width={u} height={u} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={t} strokeLinecap="round" strokeLinejoin="round" className={`shrink-0 ${className}`} aria-hidden="true"><path d={d} /></svg>
)
const PENSIL = 'M4.5 19.5l1-4.2L16 4.8l3.2 3.2L8.7 18.5z'

/** Menulis teks tanpa memutus "ke-25" atau "KUB-2" di ujung baris. */
export const Utuh = ({ children }: { children: string | null }) => (children ?? '').split(/(\S+-\d+)/).map((x, i) => (i % 2 ? <span key={i} className="whitespace-nowrap">{x}</span> : x))

interface AngkaProps {
  nilai: number; onUbah: (x: number) => void; label: string
  /** Tampilkan label di atas kotak. Bila tidak, label hanya dibacakan. */
  tampilLabel?: boolean
  /** Isian bernilai besar: titik dibaca sebagai pemisah ribuan */
  ribuan?: boolean
  className?: string
  /** Tulisan kecil di dalam kotak, sebelum angka */
  awalan?: string
  /** Petak di dasbor. Label berbentuk "nama (satuan)", satuannya ditulis di belakang angka. */
  petak?: boolean
}
/** Kotak angka yang menerima koma maupun titik desimal. */
export function Angka({ nilai, onUbah, label, tampilLabel = true, ribuan = false, className = '', awalan, petak = false }: AngkaProps) {
  const [ketik, setKetik] = useState<string | null>(null)
  const id = useId()
  const salah = ketik !== null && bacaAngka(ketik, ribuan) === null
  const teks = ketik ?? tulisAngka(nilai, ribuan)
  const isian = (
    <input
      id={id} className={petak ? '' : `kotak ${tampilLabel ? '' : 'mt-0 text-right'} ${salah ? 'border-red' : ''}`} type="text" inputMode="decimal" autoComplete="off"
      aria-label={tampilLabel && !petak ? undefined : label} aria-invalid={salah} aria-describedby={salah ? id + 's' : undefined}
      value={teks}
      onFocus={(e) => { setKetik(tulisAngka(nilai, ribuan)); e.target.select() }}
      onBlur={() => setKetik(null)}
      onChange={(e) => {
        setKetik(e.target.value)
        const x = bacaAngka(e.target.value, ribuan)
        if (x !== null) onUbah(x)
      }}
    />
  )
  if (petak) {
    const [nama, satuan] = label.slice(0, -1).split(' (')
    // Salinan angka yang tidak terlihat menjaga satuan tetap tepat di belakang angka
    return (
      <label className={`petak ${className}`}>
        <span>{nama}</span>
        <span className="isi"><span className="invisible whitespace-pre">{teks}</span>{salah ? <i id={id + 's'} className="text-red">Isi dengan angka.</i> : <i>{satuan}</i>}<Ikon d={PENSIL} u={15} t={2} className="ml-auto text-soft" /></span>
        {isian}
      </label>
    )
  }
  return (
    <div className={`relative min-w-0 ${className}`}>
      {awalan && <span aria-hidden="true" className="pointer-events-none absolute top-3 left-3 text-soft">{awalan}</span>}
      {tampilLabel && <label htmlFor={id} className="block text-sm font-medium">{label}</label>}
      {isian}
      {salah && <span id={id + 's'} className="block text-sm text-red">Isi dengan angka.</span>}
    </div>
  )
}

/**
 * Petak pilihan di dasbor. Nilainya ditulis sendiri supaya tidak terpotong, daftarnya tetap bawaan perangkat.
 * `tulis`: isian bebas pengganti nilai; daftar pilihan lalu hanya terbuka dari panahnya.
 */
export const Pilih = ({ label, teks, nilai, onUbah, tulis, className = '', children }: { label: string; teks: string; nilai: string | number; onUbah: (x: string) => void; tulis?: ReactNode; className?: string; children: ReactNode }) => (
  <div className={`petak ${className}`}>
    <span aria-hidden="true">{label}</span>
    <span aria-hidden="true" className="isi"><span className="min-w-0 flex-1 [overflow-wrap:anywhere]">{!tulis && <Utuh>{teks}</Utuh>}</span><Ikon d="M6 9.5l6 6 6-6" u={16} t={2.2} className="text-soft" /></span>
    {tulis}
    <select aria-label={label} className={tulis ? 'left-auto! w-14!' : ''} value={nilai} onChange={(e) => onUbah(e.target.value)}>{children}</select>
  </div>
)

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
