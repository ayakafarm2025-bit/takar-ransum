import { useState, useSyncExternalStore } from 'react'
import type { Tema } from '../simpan/db'
import { Judul } from './Dasar'
import { tanggal } from '../lib/format'
import { useAplikasi, type Halaman } from './konteks'
import { pasangAplikasi } from './pasang'

const MENU: [Halaman, string, string][] = [
  ['panduan', 'Panduan', 'Cara mencampur, keamanan bahan, dan asal angka'],
  ['bandingkan', 'Bandingkan formula', 'Biaya dan nutrisi berdampingan'],
  ['data', 'Cadangkan dan pulihkan', 'Simpan semua data ke file, atau pindah ke HP lain'],
]
const TEMA: [Tema, string][] = [['ikut', 'Ikut HP'], ['terang', 'Terang'], ['gelap', 'Gelap']]

export function HalLainnya() {
  const { tema, setTema, cariVersi } = useAplikasi()
  const [mencari, setMencari] = useState(false)
  const pasang = useSyncExternalStore(pasangAplikasi.langganan, pasangAplikasi.baca)
  return (
    <>
      <Judul>Lainnya</Judul>
      <div className="lebar py-4 md:py-6"><div className="grid max-w-[720px] gap-4">
        <ul className="panel py-1 md:py-2">
          {MENU.map(([h, n, k]) => (
            <li key={h} className="border-b border-line last:border-0"><a href={'#/' + h} className="flex min-h-14 items-center gap-3 py-3"><span className="flex min-w-0 flex-1 flex-col"><b>{n}</b><span className="text-sm text-soft">{k}</span></span><svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className="shrink-0 text-soft" aria-hidden="true"><path d="M9 5l7 7-7 7" /></svg></a></li>
          ))}
        </ul>
        <section className="panel"><h2 className="mb-3">Tampilan</h2>
        <div className="pilihan grid-cols-3" role="group" aria-label="Tampilan">
          {TEMA.map(([t, n]) => <button key={t} className="tombol px-2" aria-pressed={t === tema} onClick={() => setTema(t)}>{n}</button>)}
        </div>
        </section>
        <section className="panel"><h2 className="mb-3">Pasang di HP</h2>
        {pasang === 'terpasang' ? <p>Aplikasi sudah terpasang di HP ini.</p>
          : pasang === 'siap' ? <button className="tombol utama" onClick={() => void pasangAplikasi.minta()}>Pasang aplikasi</button>
          : <p>Buka halaman ini di Chrome, tekan tombol menu titik tiga di kanan atas, lalu pilih <b>Instal aplikasi</b> atau <b>Tambahkan ke layar utama</b>.</p>}
        <p className="mt-2 text-soft">Setelah dibuka sekali dengan internet, aplikasi bisa dipakai tanpa internet. Data Anda hanya tersimpan di HP ini.</p></section>
        <section className="panel"><h2 className="mb-3">Versi aplikasi</h2>
        <p className="mb-3">Versi {tanggal(__DIBANGUN__)}, pukul {new Date(__DIBANGUN__).toLocaleTimeString('id-ID', { hour: '2-digit', minute: '2-digit' })}</p>
        <button className="tombol" disabled={mencari} onClick={() => { setMencari(true); void cariVersi().finally(() => setMencari(false)) }}>{mencari ? 'Memeriksa…' : 'Periksa versi baru'}</button></section>
        <p><a href="./privasi.html" className="tautan">Kebijakan privasi</a></p>
      </div></div>
    </>
  )
}
