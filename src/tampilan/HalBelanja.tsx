import { useState } from 'react'
import { berat, nf, rupiah } from '../lib/format'
import { biayaDengan, daftarBelanja, judul, PERINGATAN_KALSIUM, teksBelanja } from '../mesin/ringkas'
import { Angka, Judul, TandaContoh } from './Dasar'
import { useAplikasi } from './konteks'
import { LembarBelanja } from './LembarCetak'
import { usePilihan } from './pilihan'

export function HalBelanja() {
  const { cetak, bagikanTeks, hargaBaru } = useAplikasi()
  const pilihan = usePilihan()
  const [kunci, setKunci] = useState('kini')
  const [cara, setCara] = useState<'hari' | 'kg'>('hari')
  const [hari, setHari] = useState(7)
  const [kg, setKg] = useState(100)
  const p = pilihan.find((x) => x.kunci === kunci) ?? pilihan[0]
  const total = cara === 'hari' ? p.hasil.perHari * hari : kg
  // Belanja memakai harga terakhir yang dicatat, walau formula disimpan dengan harga lama
  const hasil = { ...p.hasil, rp: biayaDengan(p.hasil, hargaBaru), on: p.hasil.on.map((b) => (hargaBaru[b.id] !== undefined ? { ...b, rp: hargaBaru[b.id], contoh: false } : b)) }
  const baris = daftarBelanja(hasil, total)
  const nama = p.kunci === 'kini' ? judul(p.kerja) : `${p.nama} (${judul(p.kerja)})`
  return (
    <>
      <Judul>Daftar belanja</Judul>
      <div className="lebar grid gap-4 py-4 md:py-6 dua:grid-cols-2 dua:items-start dua:gap-5">
        <div className="panel">
        <label className="block text-sm font-medium">Formula
          <select className="kotak" value={p.kunci} onChange={(e) => setKunci(e.target.value)}>
            {pilihan.map((x) => <option key={x.kunci} value={x.kunci}>{x.nama}</option>)}
          </select>
        </label>
        <div className="pilihan my-3 grid-cols-2" role="group" aria-label="Dihitung menurut">
          <button className="tombol px-2" aria-pressed={cara === 'hari'} onClick={() => setCara('hari')}>Untuk berapa hari</button>
          <button className="tombol px-2" aria-pressed={cara === 'kg'} onClick={() => setCara('kg')}>Untuk berapa kg</button>
        </div>
        {cara === 'hari'
          ? <><Angka label="Jumlah hari" ribuan nilai={hari} onUbah={setHari} /><p className="mt-1 text-sm text-soft">{nf(p.kerja.ekor)} ekor × {nf(p.kerja.gram)} gram × {nf(hari)} hari = {nf(total, 1)} kg pakan</p></>
          : <Angka label="Jumlah pakan (kg)" ribuan nilai={kg} onUbah={setKg} />}
        {cara === 'hari' && hari > 21 && <p className="awas mt-3">Pakan campuran sebaiknya habis dalam 2 sampai 3 minggu. Beli dan campur bertahap.</p>}
        {!p.hasil.memenuhi && <p className="awas mt-3">{p.hasil.pesan}</p>}
        {p.hasil.tinggiKalsium && <p className="awas mt-3">{PERINGATAN_KALSIUM}</p>}
        {!p.hasil.galat && !baris.length && <p className="mt-4">Isi jumlah lebih dari nol.</p>}
        </div>
        {baris.length > 0 && (
          <div className="panel">
            <h2>Yang perlu dibeli</h2>
            <ul className="mt-2 tabular-nums" data-testid="belanja">
              {baris.map((b) => (
                <li key={b.id} className="flex justify-between gap-3 border-b border-line py-2.5">
                  <span className="min-w-0 [overflow-wrap:anywhere]"><span className="font-medium">{b.n}</span><br /><span className="text-soft">{berat(b.kg)}</span></span>
                  <span className="shrink-0 text-right">{rupiah(b.rp)}{b.contoh && <><br /><TandaContoh /></>}</span>
                </li>
              ))}
              <li className="flex justify-between gap-3 py-3 text-lg font-bold"><span>Total {nf(total, 1)} kg</span><span>{rupiah(baris.reduce((a, b) => a + b.rp, 0))}</span></li>
            </ul>
            <div className="mt-4 flex flex-wrap gap-2">
              <button className="tombol utama" onClick={() => bagikanTeks(teksBelanja(nama, total, baris))}>Salin untuk WhatsApp</button>
              <button className="tombol" onClick={() => cetak(<LembarBelanja nama={nama} kg={total} baris={baris} tinggiKalsium={p.hasil.tinggiKalsium} />, 'Daftar belanja pakan')}>Cetak atau PDF</button>
            </div>
          </div>
        )}
      </div>
    </>
  )
}
