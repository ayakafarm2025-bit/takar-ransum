import { useLiveQuery } from 'dexie-react-hooks'
import { useState } from 'react'
import { rupiah, tanggal } from '../lib/format'
import { faseUntuk, B0, bahanAwal, NK, NN, T, type Bahan } from '../mesin/data'
import { riwayat } from '../simpan/db'
import { Angka, Judul, TandaContoh, Yakin } from './Dasar'
import { useAplikasi } from './konteks'

function Riwayat({ id }: { id: string }) {
  const isi = useLiveQuery(() => riwayat(id), [id])
  if (!isi) return null
  if (!isi.length) return <p className="text-sm text-soft">Belum ada catatan. Harga yang Anda isi akan dicatat beserta tanggalnya.</p>
  return (
    <ul className="tabular-nums">
      {isi.map((x, i) => {
        const beda = isi[i + 1] ? x.rp - isi[i + 1].rp : 0
        return (
          <li key={x.tanggal} className="flex flex-wrap justify-between gap-x-3 border-b border-line py-1.5">
            <span>{tanggal(x.tanggal)}</span>
            <span><b>{rupiah(x.rp)}</b>{beda !== 0 && <span className="text-sm text-soft"> {beda > 0 ? 'naik' : 'turun'} {rupiah(Math.abs(beda))}</span>}</span>
          </li>
        )
      })}
    </ul>
  )
}

function Baris({ b, onHapus }: { b: Bahan; onHapus: () => void }) {
  const { ubahBahan, ubahHarga } = useAplikasi()
  const [terbuka, setTerbuka] = useState(false)
  const bawaan = B0.find((x) => x[0] === b.id)
  return (
    <li className="border-b border-line py-2">
      <div className="grid grid-cols-[minmax(0,1fr)_128px] items-center gap-x-3">
        <label className="flex min-h-12 cursor-pointer items-center gap-3">
          <input type="checkbox" className="size-6 shrink-0 accent-utama" checked={b.on} onChange={(e) => ubahBahan(b.id, { on: e.target.checked })} />
          <span className={`min-w-0 [overflow-wrap:anywhere] ${b.on ? 'font-medium' : 'text-soft'}`}>{b.n}</span>
        </label>
        <Angka tampilLabel={false} awalan="Rp" label={`Harga ${b.n} per kg`} ribuan nilai={b.rp} onUbah={(rp) => ubahHarga(b, rp)} />
      </div>
      {b.contoh && (
        <div className="flex flex-wrap items-center justify-between gap-x-2 pl-9 text-sm">
          <TandaContoh />
          <button className="min-h-11 pl-2 font-medium text-aksen underline underline-offset-4" aria-label={`Harga ${b.n} sudah sesuai`} onClick={() => ubahHarga(b, b.rp)}>Harga ini sesuai</button>
        </div>
      )}
      {b.on && b.max === 0 && <p className="text-sm font-medium text-red">Tidak dipakai: batas bahan ini 0% pada fase yang dipilih.</p>}
      {b.min > b.max && <p className="text-sm font-medium text-red">Batas minimum lebih besar dari maksimum.</p>}
      <details onToggle={(e) => setTerbuka(e.currentTarget.open)}>
        <summary className="text-sm text-soft">Batas, nutrisi, dan riwayat harga</summary>
        {terbuka && (
          <div className="pb-3">
            {b.note && <p className="mb-2 font-medium">{b.note}</p>}
            <div className="grid grid-cols-2 items-end gap-2 sm:grid-cols-3">
              <Angka label="Minimum (%)" nilai={b.min} onUbah={(min) => ubahBahan(b.id, { min })} />
              <Angka label="Maksimum (%)" nilai={b.max} onUbah={(max) => ubahBahan(b.id, { max })} />
              {NK.map((n, j) => (
                <Angka key={n} label={`${NN[n][0]} (${NN[n][1]})`} ribuan={n === 'em'} nilai={b.v[j]} onUbah={(x) => ubahBahan(b.id, { v: b.v.map((y, i) => (i === j ? x : y)) })} />
              ))}
            </div>
            {bawaan && bawaan[3].some((x, i) => x !== b.v[i]) && (
              <button className="tombol mt-2" onClick={() => ubahBahan(b.id, { v: [...bawaan[3]] })}>Kembalikan angka nutrisi</button>
            )}
            <h3 className="mt-4">Riwayat harga</h3>
            <Riwayat id={b.id} />
            {b.own && <button className="tombol mt-3" onClick={onHapus}>Hapus bahan</button>}
          </div>
        )}
      </details>
    </li>
  )
}

export function HalBahan() {
  const { kerja: k, ubah, kabari } = useAplikasi()
  const [nama, setNama] = useState('')
  const [yakin, setYakin] = useState<Bahan | 'semua' | null>(null)
  const kolom = faseUntuk(k)[3]
  const tambah = () => {
    const n = nama.trim()
    if (!n) return
    ubah((x) => ({ ...x, b: [...x.b, { id: 'own' + Date.now(), n, rp: 0, v: [0, 0, 0, 0, 0, 0, 0], max: 20, min: 0, on: false, c: '#7a8f3c', note: 'Isi harga dan nutrisi dulu, baru centang.', own: true, contoh: false }] }))
    setNama('')
    kabari(`${n} ditambahkan di urutan paling bawah.`)
  }
  return (
    <>
      <Judul>Bahan dan harga</Judul>
      <div className="lebar py-4 md:py-6">
        <div className="panel">
        <p>Centang bahan yang tersedia, lalu isi harga per kg di tempat Anda. Batas pemakaian berlaku untuk <b>{T[k.a].n}, {faseUntuk(k)[0]}</b>.</p>
        <p className="mt-2 text-sm text-soft">Angka bertanda <TandaContoh /> bukan harga di tempat Anda. Mutu bahan sangat berbeda antar pemasok, jadi ganti angka nutrisinya dengan hasil lab bila ada.</p>
        {(kolom === 3 || kolom === 4) && <p className="awas mt-3">Batas bahan untuk itik muda adalah nilai umum yang belum terverifikasi.</p>}
        </div>
        <ul className="panel mt-4 gap-x-12 py-2 md:py-3 lg:grid lg:grid-cols-2 lg:items-start">
          {k.b.map((b) => <Baris key={b.id} b={b} onHapus={() => setYakin(b)} />)}
        </ul>
        <form className="panel mt-4 flex flex-wrap items-end gap-2" onSubmit={(e) => { e.preventDefault(); tambah() }}>
          <label className="flex-1 basis-48 text-sm font-medium">Nama bahan baru
            <input className="kotak" value={nama} maxLength={40} onChange={(e) => setNama(e.target.value)} />
          </label>
          <button className="tombol" disabled={!nama.trim()}>Tambah bahan</button>
        </form>
        <button className="tombol mt-4" onClick={() => setYakin('semua')}>Kembalikan semua bahan</button>
      </div>
      {yakin === 'semua' && (
        <Yakin judul="Kembalikan semua bahan?" ya="Kembalikan" onTutup={() => setYakin(null)}
          isi="Bahan tambahan di daftar ini dihapus. Harga, batas, dan nutrisi kembali ke angka bawaan. Riwayat harga dan formula tersimpan tidak berubah."
          onYa={() => { ubah((x) => ({ ...x, b: bahanAwal(kolom), mode: 'auto', kg: {} })); setYakin(null) }} />
      )}
      {yakin && yakin !== 'semua' && (
        <Yakin judul={`Hapus ${yakin.n}?`} ya="Hapus" onTutup={() => setYakin(null)} isi="Bahan ini dihapus dari daftar. Formula yang sudah tersimpan tidak berubah."
          onYa={() => { ubah((x) => ({ ...x, b: x.b.filter((b) => b.id !== yakin.id) })); setYakin(null) }} />
      )}
    </>
  )
}
