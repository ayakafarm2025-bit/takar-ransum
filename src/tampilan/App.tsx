import { useLiveQuery } from 'dexie-react-hooks'
import { useCallback, useEffect, useMemo, useRef, useState, type ReactNode } from 'react'
import { createPortal, flushSync } from 'react-dom'
import { useRegisterSW } from 'virtual:pwa-register/react'
import { ringkas } from '../lib/format'
import { hitung } from '../mesin/hitung'
import { catatHarga, db, simpanMeja, simpanTema, terbaru, type Meja, type Tema } from '../simpan/db'
import { HalBahan } from './HalBahan'
import { HalBandingkan } from './HalBandingkan'
import { HalBelanja } from './HalBelanja'
import { HalData } from './HalData'
import { HalFormula } from './HalFormula'
import { HalHitung } from './HalHitung'
import { HalLainnya } from './HalLainnya'
import { HalPanduan } from './HalPanduan'
import { Dialog, Merek } from './Dasar'
import { Konteks, type Aplikasi, type Halaman } from './konteks'
import { pantauVersi, pasangSaatAman, periksaVersi } from './versi'

const ISI: Record<Halaman, () => ReactNode> = {
  hitung: HalHitung, bahan: HalBahan, formula: HalFormula, belanja: HalBelanja,
  lainnya: HalLainnya, panduan: HalPanduan, bandingkan: HalBandingkan, data: HalData,
}
const TAB: [Halaman, string, string, Halaman[]][] = [
  ['hitung', 'Hitung', 'M5 3h14v18H5zM8 7h8M8 12h2M14 12h2M8 16h2M14 16h2', []],
  ['bahan', 'Bahan', 'M12 21V9M12 9c0-4 3-6 7-6 0 4-3 6-7 6zM12 14c0-3-2-5-6-5 0 3 2 5 6 5z', []],
  ['formula', 'Formula', 'M5 3h14v18l-7-5-7 5z', ['bandingkan']],
  ['belanja', 'Belanja', 'M4 8h16l-2 13H6zM8 8a4 4 0 0 1 8 0', []],
  ['lainnya', 'Lainnya', 'M4 6h16M4 12h16M4 18h16', ['panduan', 'data']],
]
const dariAlamat = (): Halaman => {
  const h = location.hash.slice(2)
  return Object.hasOwn(ISI, h) ? (h as Halaman) : 'hitung'
}
const temaNyata = (t: Tema, gelap: boolean) => (t === 'ikut' ? (gelap ? 'gelap' : 'terang') : t)

export function App({ meja: mejaMula, tema: temaMula, gagal: gagalMula }: { meja: Meja; tema: Tema; gagal: boolean }) {
  const [meja, setMeja] = useState(mejaMula)
  const [tema, aturTema] = useState(temaMula)
  const [gagal, setGagal] = useState(gagalMula)
  const [hal, setHal] = useState(dariAlamat)
  const [pesan, setPesan] = useState('')
  const [salin, setSalin] = useState<string | null>(null)
  const [lembar, setLembar] = useState<ReactNode>(null)
  const jam = useRef(0)
  const semuaHarga = useLiveQuery(() => db.harga.toArray(), [])
  const hargaBaru = useMemo(() => terbaru(semuaHarga ?? []), [semuaHarga])
  const hasil = useMemo(() => hitung(meja.kerja, ringkas), [meja.kerja])
  const [daftarSW, setDaftarSW] = useState<ServiceWorkerRegistration>()
  const [nanti, setNanti] = useState(false)
  const { needRefresh: [adaBaru, setAdaBaru], updateServiceWorker } = useRegisterSW({ onRegisteredSW: (_, r) => setDaftarSW(r) })

  // Jangan muat ulang sendiri bila data terakhir gagal tersimpan
  const adaIsian = hal === 'bahan' || hal === 'belanja' || hal === 'bandingkan' || hal === 'data'
  useEffect(() => (adaBaru && !gagal ? pasangSaatAman(adaIsian, () => void updateServiceWorker(true)) : undefined), [adaBaru, gagal, adaIsian, updateServiceWorker])
  useEffect(() => (daftarSW ? pantauVersi(daftarSW) : undefined), [daftarSW])

  useEffect(() => { simpanMeja(meja).then(() => setGagal(false), () => setGagal(true)) }, [meja])
  useEffect(() => {
    const mq = matchMedia('(prefers-color-scheme: dark)')
    const pasang = () => {
      const t = temaNyata(tema, mq.matches)
      document.documentElement.dataset.tema = t
      document.querySelector('meta[name=theme-color]')?.setAttribute('content', t === 'gelap' ? '#1f1a16' : '#ffffff')
    }
    pasang()
    mq.addEventListener('change', pasang)
    return () => mq.removeEventListener('change', pasang)
  }, [tema])
  useEffect(() => {
    const pindah = () => { setHal(dariAlamat()); scrollTo(0, 0) }
    addEventListener('hashchange', pindah)
    return () => removeEventListener('hashchange', pindah)
  }, [])

  const kabari = useCallback((p: string) => {
    setPesan(p)
    clearTimeout(jam.current)
    jam.current = window.setTimeout(() => setPesan(''), 4000)
  }, [])

  const a = useMemo((): Aplikasi => {
    const ubah: Aplikasi['ubah'] = (f) => setMeja((m) => ({ ...m, kerja: f(m.kerja), kotor: true }))
    const ubahBahan: Aplikasi['ubahBahan'] = (id, isi) => ubah((k) => ({ ...k, b: k.b.map((b) => (b.id === id ? { ...b, ...isi } : b)) }))
    return {
      meja, kerja: meja.kerja, hasil, hargaBaru, tema, setMeja, ubah, ubahBahan, kabari,
      setTema: (t) => { aturTema(t); simpanTema(t).catch(() => setGagal(true)) },
      ubahHarga: (b, rp) => { ubahBahan(b.id, { rp, contoh: false }); catatHarga(b, rp).catch(() => setGagal(true)) },
      cariVersi: async () => {
        const x = await periksaVersi(daftarSW)
        if (x === 'baru') { setAdaBaru(true); setNanti(false) }
        else kabari(x === 'terbaru' ? 'Aplikasi sudah versi terbaru.' : 'Belum bisa memeriksa. Pastikan ada internet, lalu coba lagi.')
      },
      buka: (h) => { location.hash = '/' + h },
      cetak: (isi, judul) => {
        flushSync(() => setLembar(isi))
        const lama = document.title
        document.title = judul.replace(/[\\/:*?"<>|]/g, ' ') // menjadi nama file PDF
        window.print()
        document.title = lama
      },
      bagikanTeks: (t) => {
        Promise.resolve().then(() => navigator.clipboard.writeText(t))
          .then(() => kabari('Tersalin. Tempel di WhatsApp.')).catch(() => setSalin(t))
      },
    }
  }, [meja, hasil, hargaBaru, tema, kabari, daftarSW, setAdaBaru])

  const Isi = ISI[hal]
  return (
    <Konteks value={a}>
      <div id="layar" className="pb-24 md:pb-10 md:pl-56">
        {gagal && <p role="alert" className="lebar my-2 font-bold text-red">Data tidak bisa disimpan di HP ini. Periksa sisa memori HP dan jangan memakai mode penyamaran.</p>}
        <main><Isi /></main>
        <div role="status" className="pointer-events-none fixed inset-x-0 bottom-20 z-20 px-4 text-center md:bottom-6 md:left-56">
          {pesan && <span className="inline-block rounded-lg bg-ink px-4 py-2 font-medium text-bg">{pesan}</span>}
        </div>
        {adaBaru && !nanti && (
          <div role="alert" className="fixed inset-x-2 bottom-20 z-10 mx-auto flex max-w-md flex-wrap items-center gap-2 rounded-xl border border-tepi bg-field p-3 shadow-lg md:bottom-6">
            <span className="flex-1 basis-40">Versi baru aplikasi sudah siap.</span>
            <button className="tombol" onClick={() => setNanti(true)}>Nanti</button>
            <button className="tombol utama" onClick={() => void updateServiceWorker(true)}>Perbarui</button>
          </div>
        )}
        <nav aria-label="Menu utama" className="fixed inset-x-0 bottom-0 z-10 border-t border-line bg-field pb-[env(safe-area-inset-bottom)] md:inset-y-0 md:right-auto md:w-56 md:border-t-0 md:border-r">
          <div className="hidden min-h-[73px] items-center gap-3 border-b border-line px-5 leading-tight md:flex">
            <Merek><b className="text-lg">Takar Ransum</b><br /><span className="text-sm text-soft">Ayaka Farm</span></Merek>
          </div>
          <div className="mx-auto grid max-w-[640px] grid-cols-5 md:grid-cols-1 md:gap-1 md:p-3">
            {TAB.map(([h, n, d, anak]) => {
              const aktif = h === hal || anak.includes(hal)
              return (
                <a key={h} href={'#/' + h} aria-current={aktif ? 'page' : undefined}
                  className={`flex min-h-16 flex-col items-center justify-center gap-0.5 text-[13px] md:min-h-12 md:flex-row md:justify-start md:gap-3 md:rounded-lg md:px-3 md:text-base ${aktif ? 'font-bold text-ink md:bg-bg' : 'font-medium text-soft'}`}>
                  <span className={`grid h-7 w-14 place-items-center rounded-full md:w-6 ${aktif ? 'bg-utama text-di-utama md:bg-transparent md:text-aksen' : ''}`}>
                    <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinejoin="round" strokeLinecap="round" aria-hidden="true"><path d={d} /></svg>
                  </span>
                  {n}
                </a>
              )
            })}
          </div>
        </nav>
        {salin !== null && (
          <Dialog judul="Salin teks ini" onTutup={() => setSalin(null)}>
            <p className="mb-2">Tekan lama pada teks, pilih semua, lalu salin.</p>
            <textarea className="kotak mb-3" readOnly rows={9} value={salin} aria-label="Teks untuk disalin" onFocus={(e) => e.target.select()} />
            <button className="tombol utama" onClick={() => setSalin(null)}>Tutup</button>
          </Dialog>
        )}
      </div>
      {createPortal(<div className="lembar-cetak">{lembar}</div>, document.body)}
    </Konteks>
  )
}
