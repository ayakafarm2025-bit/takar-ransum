import { berat, nf, rupiah, tanggal } from '../lib/format'
import { acuanLama, faseUntuk, NN } from '../mesin/data'
import type { Hasil, Kerja } from '../mesin/hitung'
import { adaHargaContoh, judul, PERINGATAN_KALSIUM, type BarisBelanja } from '../mesin/ringkas'
import { catatanTernak } from '../mesin/strain'
import { Logo } from './Logo'
import { teksNilai, teksTarget } from './Nutrisi'

const kini = () => tanggal(new Date().toISOString())

export function LembarFormula({ kerja, hasil: h, nama }: { kerja: Kerja; hasil: Hasil; nama?: string }) {
  return (
    <>
      <div className="kop"><Logo /><div><h1>{nama || 'Formula ransum'}</h1><p>{judul(kerja)}. Dicetak {kini()} dari Takar Ransum, Ayaka Farm.</p></div></div>
      <p className="penting">{h.pesan}</p>
      {h.tinggiKalsium && <p className="penting">PERINGATAN: {PERINGATAN_KALSIUM}</p>}
      <h2>Takaran untuk {nf(h.total, 1)} kg</h2>
      <table>
        <thead><tr><th>Bahan</th><th>%</th><th>Berat</th><th>Harga/kg</th><th>Biaya</th></tr></thead>
        <tbody>
          {h.on.map((b, i) => h.pct[i] > 0.0004 && (
            <tr key={b.id}><td>{b.n}</td><td>{nf(h.pct[i], 2)}</td><td>{berat((h.pct[i] * h.total) / 100)}</td><td>{rupiah(b.rp)}{b.contoh ? ' *' : ''}</td><td>{rupiah(((h.pct[i] * h.total) / 100) * b.rp)}</td></tr>
          ))}
          <tr><td><b>Total</b></td><td>{nf(h.galat ? 0 : 100, 2)}</td><td>{nf(h.total, 2)} kg</td><td /><td><b>{rupiah(h.rp * h.total)}</b></td></tr>
        </tbody>
      </table>
      {adaHargaContoh(h) && <p>* Harga contoh, belum diganti dengan harga di tempat Anda.</p>}
      <p>Biaya {rupiah(h.rp)} per kg. {nf(kerja.ekor)} ekor × {nf(kerja.gram, 1)} gram = {nf(h.perHari, 1)} kg per hari, {rupiah(h.perHari * h.rp)} per hari.</p>
      <div className="utuh">
        <h2>Nutrisi</h2>
        <table>
          <thead><tr><th>Nutrisi</th><th>Isi</th><th>Target</th><th>Keterangan</th></tr></thead>
          <tbody>{h.nutrisi.map((n) => <tr key={n.k}><td>{NN[n.k][0]} ({NN[n.k][1]})</td><td>{teksNilai(n)}</td><td>{teksTarget(n)}</td><td>{n.ket}{n.belumVerifikasi ? '; target belum terverifikasi' : ''}</td></tr>)}</tbody>
        </table>
        <p>Sumber target: {faseUntuk(kerja)[4]}{acuanLama(kerja) ? ' (acuan lama)' : ''} {catatanTernak(kerja)}</p>
      </div>
    </>
  )
}

export function LembarBelanja({ nama, kg, baris, tinggiKalsium }: { nama: string; kg: number; baris: BarisBelanja[]; tinggiKalsium: boolean }) {
  return (
    <>
      <div className="kop"><Logo /><div><h1>Daftar belanja pakan</h1><p>{nama}. Untuk {nf(kg, 1)} kg pakan. Dicetak {kini()} dari Takar Ransum, Ayaka Farm.</p></div></div>
      {tinggiKalsium && <p className="penting">PERINGATAN: {PERINGATAN_KALSIUM}</p>}
      <table>
        <thead><tr><th>Bahan</th><th>Berat</th><th>Perkiraan biaya</th></tr></thead>
        <tbody>
          {baris.map((b) => <tr key={b.id}><td>☐ {b.n}</td><td>{berat(b.kg)}</td><td>{rupiah(b.rp)}{b.contoh ? ' *' : ''}</td></tr>)}
          <tr><td><b>Total</b></td><td>{nf(kg, 2)} kg</td><td><b>{rupiah(baris.reduce((a, b) => a + b.rp, 0))}</b></td></tr>
        </tbody>
      </table>
      {baris.some((b) => b.contoh) && <p>* Harga contoh, belum diganti dengan harga di tempat Anda.</p>}
    </>
  )
}
