import { useState } from 'react'
import { hariIni, tanggal } from '../lib/format'
import { bacaCadangan, buatCadangan, pulihkan, type Cadangan } from '../simpan/cadangan'
import { lengkapiKerja } from '../simpan/db'
import { Judul, Yakin } from './Dasar'
import { useAplikasi } from './konteks'

export function HalData() {
  const { buka, kabari, setMeja, setTema } = useAplikasi()
  const [calon, setCalon] = useState<Cadangan | null>(null)
  const [galat, setGalat] = useState('')
  const unduh = async () => {
    try {
      const url = URL.createObjectURL(new Blob([JSON.stringify(await buatCadangan(), null, 1)], { type: 'application/json' }))
      const a = document.createElement('a')
      a.href = url
      a.download = `cadangan-takar-ransum-${hariIni()}.json`
      a.click()
      setTimeout(() => URL.revokeObjectURL(url), 60000)
      kabari('File cadangan dibuat. Lihat di folder Download.')
    } catch { setGalat('Cadangan gagal dibuat. Periksa sisa memori HP.') }
  }
  const pilih = async (f: File | undefined) => {
    setGalat('')
    if (!f) return
    if (f.size > 20_000_000) return setGalat('File terlalu besar untuk cadangan Takar Ransum.')
    try { setCalon(bacaCadangan(await f.text())) } catch (e) { setGalat(`${(e as Error).message} Data Anda tidak berubah.`) }
  }
  const jalankan = async () => {
    const c = calon!
    setCalon(null)
    try {
      await pulihkan(c)
      setMeja({ ...c.meja, kerja: lengkapiKerja(c.meja.kerja) })
      setTema(c.tema)
      kabari('Data berhasil dipulihkan.')
    } catch { setGalat('Gagal memulihkan. Data Anda tidak berubah.') }
  }
  return (
    <>
      <Judul kembali={() => buka('lainnya')}>Cadangan data</Judul>
      <div className="lebar py-4 md:py-6"><div className="grid max-w-[720px] gap-4">
        <p>Semua data hanya ada di HP ini. Data bisa hilang bila HP rusak atau data Chrome dihapus. Buat cadangan secara berkala.</p>
        <section className="panel"><h2 className="mb-2">Cadangkan</h2>
        <p className="mb-3">File berisi semua formula, riwayat harga, dan campuran yang sedang dibuka. Simpan juga di tempat lain, misalnya kirim ke WhatsApp Anda sendiri.</p>
        <button className="tombol utama" onClick={() => void unduh()}>Simpan file cadangan</button>
        </section>
        <section className="panel"><h2 className="mb-2">Pulihkan</h2>
        <p className="mb-3">Isi file akan <b>menggantikan semua data</b> di HP ini.</p>
        <label className="tombol relative focus-within:outline-3 focus-within:outline-offset-2 focus-within:outline-ink">Pilih file cadangan
          <input type="file" accept=".json,application/json" className="absolute -inset-0.5 h-[calc(100%+4px)] w-[calc(100%+4px)] cursor-pointer opacity-0"
            onChange={(e) => { const f = e.target.files?.[0]; e.target.value = ''; void pilih(f) }} />
        </label>
        {galat && <p role="alert" className="awas mt-3">{galat}</p>}</section>
      </div></div>
      {calon && (
        <Yakin judul="Ganti semua data?" ya="Ganti semua data" onTutup={() => setCalon(null)} onYa={() => void jalankan()}
          isi={<>Cadangan tanggal {tanggal(calon.dibuat)} berisi {calon.formula.length} formula dan {calon.harga.length} catatan harga. Semua data yang ada di HP ini sekarang akan dihapus dan diganti.</>} />
      )}
    </>
  )
}
