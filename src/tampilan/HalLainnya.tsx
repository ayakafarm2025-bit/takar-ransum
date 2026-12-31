import { useSyncExternalStore } from 'react'
import type { Tema } from '../simpan/db'
import { Judul } from './Dasar'
import { useAplikasi, type Halaman } from './konteks'
import { pasangAplikasi } from './pasang'

const MENU: [Halaman, string, string][] = [
  ['panduan', 'Panduan', 'Cara mencampur, keamanan bahan, dan asal angka'],
  ['bandingkan', 'Bandingkan formula', 'Biaya dan nutrisi berdampingan'],
  ['data', 'Cadangkan dan pulihkan', 'Simpan semua data ke file, atau pindah ke HP lain'],
]
const TEMA: [Tema, string][] = [['ikut', 'Ikut HP'], ['terang', 'Terang'], ['gelap', 'Gelap']]

export function HalLainnya() {
  const { tema, setTema } = useAplikasi()
  const pasang = useSyncExternalStore(pasangAplikasi.langganan, pasangAplikasi.baca)
  return (
    <>
      <Judul>Lainnya</Judul>
      <div className="lebar py-5 md:max-w-[720px]">
        <ul>
          {MENU.map(([h, n, k]) => (
            <li key={h} className="border-b border-line"><a href={'#/' + h} className="flex min-h-14 flex-col justify-center py-3"><b className="text-lg">{n}</b><span className="text-soft">{k}</span></a></li>
          ))}
        </ul>
        <h2 className="mt-7 mb-2">Tampilan</h2>
        <div className="grid grid-cols-3 gap-2" role="group" aria-label="Tampilan">
          {TEMA.map(([t, n]) => <button key={t} className="tombol px-2" aria-pressed={t === tema} onClick={() => setTema(t)}>{n}</button>)}
        </div>
        <h2 className="mt-7 mb-2">Pasang di HP</h2>
        {pasang === 'terpasang' ? <p>Aplikasi sudah terpasang di HP ini.</p>
          : pasang === 'siap' ? <button className="tombol utama" onClick={() => void pasangAplikasi.minta()}>Pasang aplikasi</button>
          : <p>Buka halaman ini di Chrome, tekan tombol menu titik tiga di kanan atas, lalu pilih <b>Instal aplikasi</b> atau <b>Tambahkan ke layar utama</b>.</p>}
        <p className="mt-2 text-soft">Setelah dibuka sekali dengan internet, aplikasi bisa dipakai tanpa internet. Data Anda hanya tersimpan di HP ini.</p>
      </div>
    </>
  )
}
