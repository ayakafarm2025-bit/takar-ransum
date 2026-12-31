import { useState } from 'react'
import { nf, rupiah } from '../lib/format'
import { NN } from '../mesin/data'
import { adaHargaContoh, biayaDengan, judul, PERINGATAN_KALSIUM } from '../mesin/ringkas'
import { Judul, TandaContoh, TandaRagu } from './Dasar'
import { useAplikasi } from './konteks'
import { teksNilai, teksTarget } from './Nutrisi'
import { usePilihan } from './pilihan'

export function HalBandingkan() {
  const { buka, hargaBaru } = useAplikasi()
  const pilihan = usePilihan()
  const [a, setA] = useState<string | null>(null)
  const [b, setB] = useState<string | null>(null)
  const [baru, setBaru] = useState(true)
  const cari = (k: string | null, cadangan: number) => pilihan.find((x) => x.kunci === k) ?? pilihan[Math.min(cadangan, pilihan.length - 1)]
  const dua = [cari(a, 1), cari(b, pilihan.length > 2 ? 2 : 0)]
  const rp = dua.map((p) => (baru ? biayaDengan(p.hasil, hargaBaru) : p.hasil.rp))
  const contoh = dua.map((p) => adaHargaContoh(baru ? { ...p.hasil, on: p.hasil.on.map((x) => ({ ...x, contoh: x.contoh && hargaBaru[x.id] === undefined })) } : p.hasil))
  const bahan = [...new Map(dua.flatMap((p) => p.hasil.on.filter((_, i) => p.hasil.pct[i] > 0.0004).map((x) => [x.id, x.n] as const)))]
  const persen = (i: number, id: string) => { const j = dua[i].hasil.on.findIndex((x) => x.id === id); return j < 0 ? 0 : dua[i].hasil.pct[j] }
  const selisih = rp[0] - rp[1]
  const sel = 'border-b border-line py-2 pl-2 text-right align-top [overflow-wrap:anywhere]'
  const kepala = 'border-b border-line py-2 text-left align-top font-medium'
  const gagal = dua.some((p) => p.hasil.galat)
  return (
    <>
      <Judul kembali={() => buka('formula')}>Bandingkan</Judul>
      <div className="lebar py-4 md:py-6"><div className="panel max-w-[860px]">
        {pilihan.length < 2 && <p className="mb-3">Simpan minimal satu formula dulu untuk dibandingkan dengan campuran yang sedang dibuka.</p>}
        <div className="grid gap-3 sm:grid-cols-2">
          {([['Formula A', dua[0], setA], ['Formula B', dua[1], setB]] as const).map(([l, p, set]) => (
            <label key={l} className="block text-sm font-medium">{l}
              <select className="kotak" value={p.kunci} onChange={(e) => set(e.target.value)}>
                {pilihan.map((x) => <option key={x.kunci} value={x.kunci}>{x.nama}</option>)}
              </select>
            </label>
          ))}
        </div>
        <div className="my-3 grid grid-cols-2 gap-2" role="group" aria-label="Harga yang dipakai">
          <button className="tombol px-2" aria-pressed={baru} onClick={() => setBaru(true)}>Harga terbaru</button>
          <button className="tombol px-2" aria-pressed={!baru} onClick={() => setBaru(false)}>Harga saat disimpan</button>
        </div>
        {(dua[0].kerja.a !== dua[1].kerja.a || dua[0].kerja.f !== dua[1].kerja.f) && <p className="awas mb-3">Ternak atau fasenya berbeda, jadi kedua formula tidak bisa saling menggantikan.</p>}
        {!gagal && dua[0].kunci !== dua[1].kunci && (
          <p className="mb-2 text-lg font-bold text-ok" data-testid="selisih">{Math.abs(selisih) < 0.5 ? 'Biaya kedua formula sama.' : `Formula ${selisih > 0 ? 'B' : 'A'} lebih murah ${rupiah(Math.abs(selisih))} per kg${dua[selisih > 0 ? 1 : 0].hasil.memenuhi ? '' : ', tetapi belum memenuhi target'}.`}</p>
        )}
        <table className="w-full table-fixed tabular-nums">
          <thead><tr><th className={kepala}><span className="sr-only">Hal</span></th><th className={sel}>Formula A</th><th className={sel}>Formula B</th></tr></thead>
          <tbody>
            <tr><th scope="row" className={kepala}>Untuk</th>{dua.map((p, i) => <td key={i} className={`${sel} text-sm`}>{judul(p.kerja)}</td>)}</tr>
            <tr><th scope="row" className={kepala}>Status</th>{dua.map((p, i) => <td key={i} className={`${sel} text-sm ${p.hasil.memenuhi ? '' : 'font-medium text-red'}`}>{p.hasil.memenuhi ? 'Target terpenuhi' : p.hasil.pesan}</td>)}</tr>
            <tr><th scope="row" className={kepala}>Biaya per kg</th>{dua.map((p, i) => <td key={i} className={sel}><b className="text-lg">{p.hasil.galat ? '–' : rupiah(rp[i])}</b>{contoh[i] && <><br /><TandaContoh /></>}</td>)}</tr>
            <tr><th scope="row" className={kepala}>Biaya per hari</th>{dua.map((p, i) => <td key={i} className={sel}>{p.hasil.galat ? '–' : rupiah(rp[i] * p.hasil.perHari)}<br /><span className="text-sm text-soft">{nf(p.hasil.perHari, 1)} kg</span></td>)}</tr>
            <tr><td colSpan={3} className="pt-5"><h2>Nutrisi</h2></td></tr>
            {dua[0].hasil.nutrisi.map((n, j) => (
              <tr key={n.k}><th scope="row" className={kepala}>{NN[n.k][0]}<br /><span className="text-sm text-soft">{NN[n.k][1]}</span></th>
                {dua.map((p, i) => { const x = p.hasil.nutrisi[j]; return <td key={i} className={sel}>{p.hasil.galat ? '–' : <><b className={x.ok ? '' : 'text-red'}>{teksNilai(x)}{x.ok ? '' : ` ${x.ket}`}</b><br /><span className="text-sm text-soft">Target {teksTarget(x)}</span>{x.belumVerifikasi && <><br /><TandaRagu /></>}</>}</td> })}
              </tr>
            ))}
            <tr><td colSpan={3} className="pt-5"><h2>Bahan (%)</h2></td></tr>
            {bahan.map(([id, n]) => <tr key={id}><th scope="row" className={`${kepala} [overflow-wrap:anywhere]`}>{n}</th>{[0, 1].map((i) => <td key={i} className={sel}>{persen(i, id) > 0.0004 ? nf(persen(i, id), 2) : '–'}</td>)}</tr>)}
          </tbody>
        </table>
        {dua.some((p) => p.hasil.tinggiKalsium) && <p className="awas mt-4">{PERINGATAN_KALSIUM}</p>}
      </div></div>
    </>
  )
}
