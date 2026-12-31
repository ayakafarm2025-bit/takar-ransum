import { useLiveQuery } from 'dexie-react-hooks'
import { useState } from 'react'
import { ringkas, rupiah, tanggal } from '../lib/format'
import { hitung } from '../mesin/hitung'
import { adaHargaContoh, judul, PERINGATAN_KALSIUM, teksFormula } from '../mesin/ringkas'
import { db, gandakanFormula, lengkapiKerja, type Formula } from '../simpan/db'
import { Judul, Nama, TandaContoh, Yakin } from './Dasar'
import { useAplikasi } from './konteks'
import { LembarFormula } from './LembarCetak'

export function HalFormula() {
  const { meja, setMeja, buka, kabari, cetak, bagikanTeks } = useAplikasi()
  const [aksi, setAksi] = useState<{ jenis: 'nama' | 'hapus' | 'buka'; f: Formula } | null>(null)
  const daftar = useLiveQuery(async () => (await db.formula.orderBy('diubah').reverse().toArray()).map((f) => ({ f, h: hitung(f.isi, ringkas) })), [])
  const bukaFormula = (f: Formula) => {
    setAksi(null)
    setMeja({ kerja: lengkapiKerja(structuredClone(f.isi)), formulaId: f.id!, kotor: false })
    buka('hitung')
  }
  const coba = (kerja: Promise<unknown>, berhasil: string) => { kerja.then(() => kabari(berhasil), () => kabari('Gagal. Periksa sisa memori HP.')); setAksi(null) }
  return (
    <>
      <Judul>Formula tersimpan</Judul>
      <div className="lebar py-4 md:py-6">
        {daftar?.length === 0 && (
          <div className="panel"><p>Belum ada formula. Buat campuran di halaman Hitung, lalu tekan Simpan formula.</p><button className="tombol utama mt-3" onClick={() => buka('hitung')}>Ke halaman Hitung</button></div>
        )}
        {!!daftar?.length && <button className="tombol" onClick={() => buka('bandingkan')}>Bandingkan dua formula</button>}
        <ul className="mt-4 grid gap-4 empty:hidden dua:grid-cols-2 dua:items-start">
          {daftar?.map(({ f, h }) => (
            <li key={f.id} data-testid="formula" className="panel">
              <div className="flex items-start justify-between gap-3">
                <h2 className="min-w-0 [overflow-wrap:anywhere]">{f.nama}</h2>
                {!h.galat && <p className="shrink-0 text-right leading-tight"><b className="text-xl">{rupiah(h.rp)}</b><br /><span className="text-sm text-soft">per kg</span></p>}
              </div>
              <p>{judul(f.isi)}</p>
              <p className="text-sm text-soft">Diubah {tanggal(f.diubah)} {!h.galat && adaHargaContoh(h) && <TandaContoh />}</p>
              {!h.memenuhi && <p className="mt-1 font-medium text-red">{h.pesan}</p>}
              {h.tinggiKalsium && <p className="awas mt-3 text-sm">{PERINGATAN_KALSIUM}</p>}
              <div className="mt-3 grid grid-cols-2 gap-2">
                <button className="tombol utama px-2" onClick={() => (meja.kotor ? setAksi({ jenis: 'buka', f }) : bukaFormula(f))}>Buka dan ubah</button>
                <button className="tombol px-2" disabled={!!h.galat} onClick={() => bagikanTeks(teksFormula(f.isi, h, f.nama))}>Salin untuk WhatsApp</button>
              </div>
              <details className="mt-1">
                <summary className="text-sm font-medium text-soft">Tindakan lain</summary>
                <div className="flex flex-wrap gap-2 pt-1">
                <button className="tombol" onClick={() => setAksi({ jenis: 'nama', f })}>Ganti nama</button>
                <button className="tombol" onClick={() => coba(gandakanFormula(f), 'Formula digandakan.')}>Gandakan</button>
                <button className="tombol" disabled={!!h.galat} onClick={() => cetak(<LembarFormula kerja={f.isi} hasil={h} nama={f.nama} />, f.nama)}>Cetak atau PDF</button>
                <button className="tombol border-red text-red" onClick={() => setAksi({ jenis: 'hapus', f })}>Hapus</button>
                </div>
              </details>
            </li>
          ))}
        </ul>
      </div>
      {aksi?.jenis === 'nama' && <Nama judul="Ganti nama" awal={aksi.f.nama} onTutup={() => setAksi(null)} onSimpan={(nama) => coba(db.formula.update(aksi.f.id!, { nama }), 'Nama diganti.')} />}
      {aksi?.jenis === 'hapus' && (
        <Yakin judul="Hapus formula?" ya="Hapus" onTutup={() => setAksi(null)} isi={<><b>{aksi.f.nama}</b> akan dihapus dari HP ini dan tidak bisa dikembalikan, kecuali dari file cadangan.</>}
          onYa={() => {
            if (meja.formulaId === aksi.f.id) setMeja({ ...meja, formulaId: null, kotor: true })
            coba(db.formula.delete(aksi.f.id!), 'Formula dihapus.')
          }} />
      )}
      {aksi?.jenis === 'buka' && (
        <Yakin judul="Buka formula ini?" ya="Buka" onTutup={() => setAksi(null)} isi="Perubahan di halaman Hitung yang belum disimpan akan hilang." onYa={() => bukaFormula(aksi.f)} />
      )}
    </>
  )
}
