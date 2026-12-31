import { useLiveQuery } from 'dexie-react-hooks'
import { useId, useState } from 'react'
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

function Baris({ b, buka, onLepas, onHapus }: { b: Bahan; buka: boolean; onLepas: () => void; onHapus: () => void }) {
  const { ubahBahan, ubahHarga } = useAplikasi()
  const [terbuka, setTerbuka] = useState(buka)
  const bawaan = B0.find((x) => x[0] === b.id)
  const id = useId()
  return (
    <li className="border-b border-line py-1 last:border-0">
      <div className="flex items-center gap-2">
        <label className="flex min-h-11 min-w-0 flex-1 cursor-pointer items-center gap-3">
          <input type="checkbox" className="size-6 shrink-0 accent-merek" checked={b.on} onChange={(e) => (e.target.checked ? ubahBahan(b.id, { on: true }) : onLepas())} />
          <span className={`min-w-0 leading-tight [overflow-wrap:anywhere] ${b.on ? 'font-medium' : 'text-soft'}`}>{b.n}</span>
        </label>
        {b.contoh && <span className="size-2 shrink-0 rounded-full bg-merek"><span className="sr-only">harga contoh</span></span>}
        <Angka className="w-[104px] shrink-0 md:w-[116px] [&_input]:min-h-11 [&_input]:bg-bg [&_input]:font-medium [&_input:not([aria-invalid=true])]:border-transparent [&>span[aria-hidden]]:top-2.5"
          tampilLabel={false} awalan="Rp" label={`Harga ${b.n} per kg`} ribuan nilai={b.rp} onUbah={(rp) => ubahHarga(b, rp)} />
        <button className="-mr-3 grid size-11 shrink-0 cursor-pointer place-items-center rounded-xl text-soft" aria-label={`Rincian ${b.n}`} aria-expanded={terbuka} aria-controls={id} onClick={() => setTerbuka(!terbuka)}>
          <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" className={`transition-transform ${terbuka ? 'rotate-90' : ''}`} aria-hidden="true"><path d="M9 5l7 7-7 7" /></svg>
        </button>
      </div>
      {b.on && b.max === 0 && <p className="pb-2 text-sm font-medium text-red">Tidak dipakai: batas bahan ini 0% pada fase yang dipilih.</p>}
      {b.min > b.max && <p className="pb-2 text-sm font-medium text-red">Batas minimum lebih besar dari maksimum.</p>}
      <div id={id} hidden={!terbuka}>
        {terbuka && (
          <div className="pt-2 pb-4">
            {b.contoh && (
              <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
                <TandaContoh />
                <button className="tombol" aria-label={`Harga ${b.n} sudah sesuai`} onClick={() => ubahHarga(b, b.rp)}>Harga ini sesuai</button>
              </div>
            )}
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
      </div>
    </li>
  )
}

export function HalBahan() {
  const { kerja: k, ubah, kabari } = useAplikasi()
  const [nama, setNama] = useState('')
  const [yakin, setYakin] = useState<Bahan | 'semua' | null>(null)
  const [isian, setIsian] = useState<string[]>([]) // bahan baru yang belum dipakai, tetapi sedang diisi
  const kolom = faseUntuk(k)[3]
  const tampil = k.b.filter((b) => b.on || isian.includes(b.id))
  const sisa = k.b.filter((b) => !tampil.includes(b))
  const tengah = Math.ceil(tampil.length / 2)
  const dipakai = k.b.filter((b) => b.on).length
  const lepas = (b: Bahan) => {
    ubah((x) => ({ ...x, b: x.b.map((y) => (y.id === b.id ? { ...y, on: false } : y)) }))
    setIsian((x) => x.filter((id) => id !== b.id))
    kabari(`${b.n} pindah ke Tidak dipakai.`)
  }
  // Bahan tanpa harga akan dianggap gratis, jadi isi dulu sebelum dipakai
  const pakai = (b: Bahan) => {
    if (b.rp > 0) { ubah((x) => ({ ...x, b: x.b.map((y) => (y.id === b.id ? { ...y, on: true } : y)) })); kabari(`${b.n} dipakai.`) }
    else { setIsian((x) => [...x, b.id]); kabari(`Isi harga ${b.n} dulu, lalu centang.`) }
  }
  const tambah = () => {
    const n = nama.trim()
    if (!n) return
    const id = 'own' + Date.now()
    ubah((x) => ({ ...x, b: [...x.b, { id, n, rp: 0, v: [0, 0, 0, 0, 0, 0, 0], max: 20, min: 0, on: false, c: '#7a8f3c', note: 'Isi harga dan nutrisi dulu, baru centang.', own: true, contoh: false }] }))
    setIsian((x) => [...x, id])
    setNama('')
    kabari(`${n} ditambahkan. Isi harga dan nutrisinya, lalu centang.`)
  }
  return (
    <>
      <Judul>Bahan dan harga</Judul>
      <div className="lebar pt-1 pb-4 md:pb-6">
        <div className="flex flex-wrap items-center justify-between gap-x-5 text-sm text-soft">
          <p><b className="text-ink">{dipakai} dari {k.b.length} bahan dipakai</b> untuk {T[k.a].n}, {faseUntuk(k)[0]}</p>
          {tampil.some((b) => b.contoh) && <p className="flex items-center gap-2"><i className="size-2 rounded-full bg-merek" />harga contoh, bukan harga di tempat Anda</p>}
        </div>
        {(kolom === 3 || kolom === 4) && <p className="awas mt-3">Batas bahan untuk itik muda adalah nilai umum yang belum terverifikasi.</p>}
        <h2 className="mt-4 mb-2 text-[17px]">Dipakai</h2>
        {tampil.length > 0
          ? (
            <div className="panel py-1 md:py-1 lg:grid lg:grid-cols-2 lg:items-start lg:gap-x-8 xl:py-1">
              {[tampil.slice(0, tengah), tampil.slice(tengah)].map((isi, i) => (
                <ul key={i} className={i ? 'border-t border-line empty:hidden lg:border-0' : ''}>{isi.map((b) => <Baris key={b.id} b={b} buka={isian.includes(b.id)} onLepas={() => lepas(b)} onHapus={() => setYakin(b)} />)}</ul>
              ))}
            </div>
          )
          : <p className="panel">Belum ada bahan yang dipakai. Tekan bahan di bawah.</p>}
        {sisa.length > 0 && (
          <>
            <h2 className="mt-5 mb-2 text-[17px]">Tidak dipakai <span className="text-sm font-medium tracking-normal text-soft">tekan untuk memakai</span></h2>
            <ul className="flex flex-wrap gap-2.5">
              {sisa.map((b) => (
                <li key={b.id} className="max-w-full"><button className="tombol max-w-full gap-2 rounded-full pl-3 font-medium [overflow-wrap:anywhere]" aria-label={`Pakai ${b.n}`} onClick={() => pakai(b)}>
                  <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" className="shrink-0 text-aksen" aria-hidden="true"><path d="M12 5v14M5 12h14" /></svg>{b.n}
                </button></li>
              ))}
            </ul>
          </>
        )}
        <form className="panel mt-6 flex flex-wrap items-end gap-2" onSubmit={(e) => { e.preventDefault(); tambah() }}>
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
