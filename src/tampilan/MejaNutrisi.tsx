import { Fragment, useDeferredValue, useMemo, type MouseEvent } from 'react'
import { berat, nf, ringkas, rupiah } from '../lib/format'
import { faseUntuk, NN, type KodeNutrisi } from '../mesin/data'
import { hitung, LETAK, type Kerja, type NilaiNutrisi } from '../mesin/hitung'
import { desimal } from '../mesin/ringkas'
import { bahanPenolong, letakGagal, targetTercapai } from '../mesin/saran'
import { Angka, Ikon } from './Dasar'
import { useAplikasi } from './konteks'
import { teksNilai } from './Nutrisi'

const GAMBAR = {
  centang: 'M5 12.5l4.5 4.5L19 7.5', awas: 'M12 4L21.5 20h-19zM12 10.5v4M12 17.2v.1', ulang: 'M4.5 5v5h5M5 10a7.5 7.5 0 1 1-.5 4',
  turun: 'M12 5v14M6 13l6 6 6-6', naik: 'M12 19V5M6 11l6-6 6 6', tambah: 'M12 5v14M5 12h14',
}
/** Ujung penggeser dan langkahnya. Hanya untuk kemudahan menggeser: angka di luar ini tetap bisa diketik. */
const GESER: Record<KodeNutrisi, [number, number, number]> = { pk: [10, 28, 0.5], em: [2400, 3300, 50], sk: [2, 14, 0.5], ca: [0, 6, 0.1], p: [0.1, 0.9, 0.05], lys: [0.4, 1.6, 0.05], met: [0.1, 0.9, 0.05] }
const KELOMPOK: [string, KodeNutrisi[]][] = [['Utama', ['pk', 'em', 'sk']], ['Mineral', ['ca', 'p']], ['Asam amino', ['lys', 'met']]]
/** Nama pendek, misalnya "Protein" untuk protein kasar. */
const nama = (k: KodeNutrisi) => (k === 'sk' ? NN.sk[0] : NN[k][0].split(' ')[0])
const satuan = (x: string, k: KodeNutrisi) => x + (k === 'em' ? ' ' : '') + NN[k][1]

/**
 * Jalur, tanda acuan, dan pegangan digambar sendiri tepat pada angkanya. Di atasnya ada input range yang tidak terlihat.
 * Hanya pegangannya yang bisa ditarik. Input range biasa berubah begitu jalurnya tersentuh, juga saat orang hanya ingin menggulir.
 */
function Penggeser({ k, label, nilai, asli, gagal, onUbah }: { k: KodeNutrisi; label: string[]; nilai: number[]; asli: number[]; gagal: boolean; onUbah: (i: number, x: number) => void }) {
  const [lo, hi, langkah] = GESER[k]
  const f = (x: number) => Math.min(1, Math.max(0, (x - lo) / (hi - lo)))
  const di = (x: number) => `calc(9px + (100% - 18px) * ${f(x)})`
  const dua = nilai.length > 1
  const geser = (i: number, x: number) => {
    // Langkahnya angka bulat, dan berhenti tepat di acuan bila acuannya tidak bulat
    const y = Math.abs(x - asli[i]) <= langkah / 2 ? asli[i] : +x.toFixed(3)
    // Minimal yang melewati maksimal ikut mendorongnya, begitu juga sebaliknya
    if (dua && (i ? y < nilai[0] : y > nilai[1])) onUbah(1 - i, y)
    onUbah(i, y)
  }
  const ketuk = (e: MouseEvent<HTMLDivElement>) => {
    if (e.target !== e.currentTarget) return
    const r = e.currentTarget.getBoundingClientRect()
    const x = lo + Math.min(1, Math.max(0, (e.clientX - r.left - 9) / (r.width - 18))) * (hi - lo)
    const i = dua && Math.abs(x - nilai[1]) < Math.abs(x - nilai[0]) ? 1 : 0
    geser(i, lo + Math.round((x - lo) / langkah) * langkah)
  }
  return (
    <div className="geser" data-beda={nilai.some((v, i) => v !== asli[i]) || undefined} data-gagal={gagal || undefined} onClick={ketuk}>
      <i className="jalur" />
      <i className="isi" style={dua ? { left: di(nilai[0]), width: `calc((100% - 18px) * ${Math.max(0, f(nilai[1]) - f(nilai[0]))})` } : { left: 0, width: di(nilai[0]) }} />
      {asli.map((v, i) => <i key={i} className="acuan" style={{ left: di(v) }} />)}
      {nilai.map((v, i) => (
        <Fragment key={i}>
          <input type="range" min={lo} max={hi} step={langkah} value={v} aria-label={`Geser ${label[i]}`} aria-valuetext={satuan(ringkas(v), k)} onChange={(e) => geser(i, +e.target.value)} />
          <i className="pegangan" style={{ left: di(v) }} />
        </Fragment>
      ))}
    </div>
  )
}

const Isian = ({ k, label, awalan, nilai, gagal, onUbah }: { k: KodeNutrisi; label: string; awalan?: string; nilai: number; gagal: boolean; onUbah: (x: number) => void }) => (
  <span className={`isian ${awalan ? 'w-[126px]' : 'w-[58px] sm:w-16'}`} data-gagal={gagal || undefined}>
    {awalan && <i className="left-2">{awalan}</i>}
    <Angka tampilLabel={false} label={label} ribuan={k === 'em'} nilai={nilai} onUbah={onUbah} className={k === 'em' ? '[&>input]:pr-10' : '[&>input]:pr-[22px]'} />
    <i className="right-2">{k === 'em' ? 'kkal' : '%'}</i>
  </span>
)

/** Satu nutrisi: acuan, isi campuran, angka yang diminta, dan penggesernya. */
function Baris({ n, t, asli, hitungan, onUbah }: { n: NilaiNutrisi; t: number[]; asli: number[]; hitungan: boolean; onUbah: (i: number, x: number) => void }) {
  const letak = LETAK[n.k]
  const dua = letak.length > 1
  const label = dua ? [`${nama(n.k)} minimal`, `${nama(n.k)} maksimal`] : [`${nama(n.k)} ${n.k === 'sk' ? 'maksimal' : 'minimal'}`]
  const gagal = hitungan && !n.ok
  const d = n.k === 'ca' ? 1 : desimal(n.k)
  const acuan = letak.map((i) => nf(asli[i], n.k === 'ca' && letak.some((j) => Math.round(asli[j] * 10) / 10 !== asli[j]) ? 2 : d)).join('–')
  return (
    <li className="baris" data-gagal={gagal || undefined}>
      <div className="flex min-h-9 items-center gap-2.5">
        <p className="flex min-w-0 flex-1 flex-wrap items-baseline gap-x-2 leading-[1.15]"><span className="text-[15px] font-semibold">{nama(n.k)}</span><span className="text-[12.5px] whitespace-nowrap text-soft">acuan {acuan}{n.belumVerifikasi && '*'}</span></p>
        {hitungan && <span className={`flex items-center gap-1 text-[13px] leading-none font-medium whitespace-nowrap tabular-nums ${gagal ? 'gagal' : 'hasil'}`}><Ikon d={n.ok ? GAMBAR.centang : n.ket === 'kurang' ? GAMBAR.turun : GAMBAR.naik} u={13} t={2.6} /><span className="sr-only">hasil</span>{teksNilai(n, n.k === 'em' ? 0 : 2)}<span className="sr-only">, {n.ket}</span></span>}
        <span className="flex items-center gap-1">
          {letak.map((i, j) => <Fragment key={i}>{j > 0 && <span className="text-soft">–</span>}<Isian k={n.k} label={label[j]} awalan={dua ? undefined : n.k === 'sk' ? 'maks' : 'min'} nilai={t[i]} gagal={gagal} onUbah={(x) => onUbah(i, x)} /></Fragment>)}
        </span>
      </div>
      <Penggeser k={n.k} label={label} nilai={letak.map((i) => t[i])} asli={letak.map((i) => asli[i])} gagal={gagal} onUbah={(j, x) => onUbah(letak[j], x)} />
    </li>
  )
}

/** Mengapa target tidak tercapai, dan pilihan sekali tekan untuk menyelesaikannya. Setiap pilihan menyebut harga pakan jadinya. */
function JalanKeluar() {
  const { kerja, ubah } = useAplikasi()
  // Mencari jalan keluar berarti mencoba puluhan campuran. Ditunda supaya penggeser tetap ringan.
  const k = useDeferredValue(kerja)
  const { gagal, baru, tolong } = useMemo(() => {
    const h = hitung(k)
    const gagal = h.nutrisi.filter((n) => !n.ok)
    return h.galat || !gagal.length ? { gagal: [], baru: null, tolong: [] } : { gagal, baru: targetTercapai(k, h), tolong: bahanPenolong(k) }
  }, [k])
  if (!gagal.length) return null
  const satu = gagal.length === 1 ? gagal[0] : null
  const angka = (n: NilaiNutrisi, t: number[]) => nf(t[letakGagal(n)], Math.max(desimal(n.k), (String(t[letakGagal(n)]).split('.')[1] ?? '').length))
  const terbalik = k.t[3] > k.t[4]
  const pilihan: { id: string; gambar: string; n: string; rp: number; f: (x: Kerja) => Kerja }[] = [
    ...(baru ? [{ id: 'target', gambar: satu?.ket === 'berlebih' ? GAMBAR.naik : GAMBAR.turun, n: satu ? `${satu.ket === 'kurang' ? 'Turunkan' : 'Naikkan'} ${nama(satu.k).toLowerCase()} ke ${angka(satu, baru.t)}` : 'Pakai angka yang bisa dicapai', rp: baru.rp, f: (x: Kerja) => ({ ...x, t: baru.t }) }] : []),
    ...tolong.map(({ b, rp }) => ({ id: b.id, gambar: GAMBAR.tambah, n: `Tambah ${b.n.toLowerCase()}`, rp, f: (x: Kerja) => ({ ...x, b: x.b.map((y) => (y.id === b.id ? { ...y, on: true } : y)) }) })),
  ]
  return (
    <div className="mx-3 mt-3 rounded-xl bg-red-muda p-3" data-testid="jalan-keluar">
      <p className="flex gap-2.5 px-0.5 text-sm leading-snug"><Ikon d={GAMBAR.awas} u={19} t={2} className="text-red" />
        <span>{terbalik ? <><b>Kalsium minimal lebih besar dari maksimal.</b> <span className="block">Ubah salah satunya.</span></>
          : satu && baru ? <><b>{nama(satu.k)} {satuan(angka(satu, k.t), satu.k)} belum bisa dicapai.</b> <span className="block">{satu.ket === 'kurang' ? 'Paling tinggi' : 'Paling rendah'} {satuan(angka(satu, baru.t), satu.k)} dengan bahan yang dicentang.</span></>
          : <><b>{gagal.length} target belum bisa dicapai bersamaan</b> dengan bahan yang dicentang: {gagal.map((n) => nama(n.k).toLowerCase()).join(', ')}.</>}</span>
      </p>
      {pilihan.length > 0 && (
        <ul className="mt-2.5 grid gap-1.5">
          {pilihan.map((x) => (
            <li key={x.id} className="grid"><button className="tombol justify-start gap-2 px-3 py-1.5 text-left" onClick={() => ubah(x.f)}><Ikon d={x.gambar} u={16} t={2.2} className="text-aksen" />
              <span className="flex min-w-0 flex-1 flex-wrap items-center justify-between gap-x-2 text-[13.5px] leading-tight"><span>{x.n}</span><span className="text-[12.5px] font-medium whitespace-nowrap text-soft">pakan jadi {rupiah(x.rp)}/kg</span></span>
            </button></li>
          ))}
        </ul>
      )}
    </div>
  )
}

/** Target nutrisi yang bisa digeser atau diketik di kiri, saran campuran yang langsung mengikuti di kanan. */
export function MejaNutrisi() {
  const { kerja: k, hasil: h, ubah } = useAplikasi()
  const asli = faseUntuk(k)[1]
  const berubah = k.t.some((v, i) => v !== asli[i])
  const gagal = h.nutrisi.filter((n) => !n.ok).length
  // Bahan yang dicentang selalu tampil semua, supaya barisnya tidak melompat saat digeser
  const isi = h.on.map((b, i) => ({ b, p: h.pct[i] > 0.0004 ? h.pct[i] : 0 }))
  const besar = Math.max(...isi.map((x) => x.p))
  const contoh = isi.some((x) => x.p && x.b.contoh)
  return (
    <div className="grid empat:grid-cols-[minmax(0,0.94fr)_minmax(0,1.06fr)]">
      <section aria-label="Target nutrisi" className="meja malam bg-kartu">
        <div className="kepala">
          <div className="min-w-0 flex-1">
            <h3>Target nutrisi</h3>
            <p className="mt-2 flex flex-wrap items-center gap-x-4 gap-y-1.5 text-[13px] leading-none text-soft"><span className="flex items-center gap-1.5"><i className="h-1 w-4 rounded-full bg-(--diam)" />acuan</span><span className="flex items-center gap-1.5"><i className="h-1 w-4 rounded-full bg-utama" />pilihan Anda</span></p>
          </div>
          {berubah && <button className="-mr-2.5 inline-flex min-h-11 cursor-pointer items-center gap-1.5 rounded-lg px-2.5 text-[13px] font-semibold text-aksen" onClick={() => ubah((x) => ({ ...x, t: [...asli] }))}><Ikon d={GAMBAR.ulang} u={14} t={2.2} />Kembali ke acuan</button>}
        </div>
        <div className="px-4 pt-2 pb-3 md:px-5 xl:px-6">
          {KELOMPOK.map(([judul, kode], i) => (
            <Fragment key={judul}>
              {i > 0 && <p aria-hidden="true" className="mt-1.5 mb-0.5 border-t border-line pt-3 text-xs leading-4 font-semibold text-soft">{judul}</p>}
              <ul aria-label={judul}>
                {h.nutrisi.filter((n) => kode.includes(n.k)).map((n) => <Baris key={n.k} n={n} t={k.t} asli={asli} hitungan={!h.galat} onUbah={(i, v) => ubah((x) => ({ ...x, t: x.t.map((z, j) => (j === i ? v : z)) }))} />)}
              </ul>
            </Fragment>
          ))}
          {h.nutrisi.some((n) => n.belumVerifikasi) && <p className="pt-1 pb-1.5 text-[12.5px] leading-4 text-soft">* Acuan umum, belum terverifikasi.</p>}
        </div>
      </section>
      <section aria-label="Saran campuran" className="flex min-w-0 flex-col">
        <div className="kepala">
          <div className="min-w-0 flex-1">
            <h3 className="text-[13px] leading-none font-normal tracking-normal text-soft">{gagal && !h.galat ? 'Campuran terdekat' : 'Saran campuran'}</h3>
            <p className="mt-2.5 text-[30px] leading-none font-bold tracking-[-0.035em] whitespace-nowrap"><span>{h.galat ? '–' : rupiah(h.rp)}</span><span className="text-sm font-medium tracking-normal text-soft"> /kg</span></p>
          </div>
          {!h.galat && (
            <div className="text-right">
              <span className={`inline-flex min-h-7 items-center gap-1.5 rounded-full px-2.5 text-[13px] leading-4 font-semibold whitespace-nowrap ${gagal ? 'bg-red-muda text-red' : 'bg-ok-latar text-ok'}`}><Ikon d={gagal ? GAMBAR.awas : GAMBAR.centang} u={14} t={2.4} /><span>{h.nutrisi.length - gagal} dari {h.nutrisi.length} <span className="max-sm:sr-only">target </span>tercapai</span></span>
              <p className="mt-2.5 text-[13px] leading-none text-soft"><b className="text-[15px] font-semibold text-ink">{rupiah(h.rp * h.total)}</b> untuk {ringkas(h.total)} kg</p>
            </div>
          )}
        </div>
        {h.galat ? <p className="awas m-3 mb-auto">{h.galat}</p> : (
          <>
            <JalanKeluar />
            <table data-testid="saran" className="isi-campuran w-full flex-1 text-[14.5px] tabular-nums">
              <thead><tr><th>Bahan</th><th className="max-sm:hidden"><span className="sr-only">Perbandingan</span></th><th>Persen</th><th>Berat</th></tr></thead>
              <tbody>
                {isi.map(({ b, p }) => (
                  <tr key={b.id} className={p ? '' : 'text-soft'}>
                    <td><span className="flex items-center gap-2.5"><i className={`size-2 shrink-0 rounded-full ${p ? '' : 'opacity-40'}`} style={{ background: b.c }} /><span className={`min-w-0 leading-tight [overflow-wrap:anywhere] ${p ? 'font-medium' : ''}`}>{b.n}</span></span></td>
                    {p ? (
                      <>
                        <td aria-hidden="true" className="w-[84px] max-sm:hidden"><i className="block h-1.5 min-w-0.5 rounded-full" style={{ background: b.c, width: `${(p / besar) * 100}%` }} /></td>
                        <td className="text-soft">{nf(p, 2)}%</td>
                        <td className="font-semibold whitespace-nowrap">{berat((p * h.total) / 100)}</td>
                      </>
                    ) : <td colSpan={3}>tidak dipakai</td>}
                  </tr>
                ))}
              </tbody>
              <tfoot><tr className="font-bold"><td>Total</td><td className="max-sm:hidden" /><td><span data-testid="total-persen">{nf(h.pct.reduce((x, y) => x + y, 0), 2)}</span>%</td><td className="whitespace-nowrap">{nf(h.total, 2)} kg</td></tr></tfoot>
            </table>
          </>
        )}
        <p className="flex items-center gap-3 border-t border-line px-4 text-[13px] text-soft md:px-5 xl:px-6"><span className="flex-1 py-2">{contoh && <i className="mr-2 inline-block size-1.5 rounded-full bg-aksen align-middle" />}{h.on.length} bahan dicentang{contoh ? ', masih harga contoh' : ''}</span><a href="#/bahan" className="tautan">Ubah bahan</a></p>
      </section>
    </div>
  )
}
