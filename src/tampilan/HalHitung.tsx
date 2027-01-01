import { useLiveQuery } from 'dexie-react-hooks'
import { useState, type ReactNode } from 'react'
import { nf, ringkas, rupiah } from '../lib/format'
import { acuanLama, B0, FASE_AWAL, faseUntuk, MINGGU, MINGGU_AKHIR, makanAcuan, makanLama, namaMinggu, NN, SUMBER_MAKAN, T, URUTAN, VERSI_ACUAN, type JenisTernak } from '../mesin/data'
import { adaHargaContoh, judul, LARANGAN_KALSIUM, teksFormula } from '../mesin/ringkas'
import { catatanTernak, keteranganStrain, LABEL_STRAIN, STRAIN } from '../mesin/strain'
import { db, mejaAwal, tambahFormula } from '../simpan/db'
import { Angka, Ikon, Nama, Pilih, TandaRagu, Utuh, Yakin } from './Dasar'
import { GrafikMakan } from './GrafikMakan'
import { Komposisi } from './Komposisi'
import { useAplikasi } from './konteks'
import { Logo } from './Logo'
import { LembarFormula } from './LembarCetak'
import { Nutrisi } from './Nutrisi'
import { Takaran } from './Takaran'

const LABEL_TARGET = ['Protein min (%)', 'Energi min (kkal/kg)', 'Serat maks (%)', 'Kalsium min (%)', 'Kalsium maks (%)', 'Fosfor tersedia min (%)', 'Lisin min (%)', 'Metionin min (%)']

const GAMBAR = {
  dompet: 'M3 7h18v13H3zM3 7l3-3h12v3M16 13.5h2', karung: 'M5 8h14l1.5 12h-17zM9 8a3 3 0 0 1 6 0', kalender: 'M4 6h16v14H4zM4 10.5h16M8.5 3.5V7M15.5 3.5V7',
  sasaran: 'M12 21a9 9 0 1 0 0-18 9 9 0 0 0 0 18zM12 15.5a3.5 3.5 0 1 0 0-7 3.5 3.5 0 0 0 0 7z', salin: 'M9 9h11v11H9zM15 5.5V4H4v11h1.5', cetak: 'M7 9V3.5h10V9M7 17H4V9h16v8h-3M7 14h10v6.5H7z',
  simpan: 'M6 3.5h12v17l-6-4.5-6 4.5z', awas: 'M12 4L21.5 20h-19zM12 10.5v4M12 17.2v.1', centang: 'M5 12.5l4.5 4.5L19 7.5',
}

/** Satu hasil: nama dan keterangannya di kiri, angkanya di kanan. Ditekan untuk membuka rinciannya. */
function Angkanya({ gambar, nama, ket, titik, nilai, satuan, ke }: { gambar: string; nama: string; ket: string; titik?: string; nilai: string; satuan?: string; ke: string | (() => void) }) {
  const kelas = '-mx-2 flex min-h-[68px] min-w-0 flex-1 cursor-pointer items-center gap-3 rounded-xl px-2 text-left hover:bg-isian'
  const isi = (
    <>
      <span className="grid size-9 shrink-0 place-items-center rounded-[10px] bg-isian text-aksen"><Ikon d={gambar} /></span>
      <span className="min-w-0 flex-1 leading-tight"><span className="text-[15px] font-semibold">{nama}</span><span className="mt-1 flex items-center gap-1.5 text-[13px] text-soft">{titik && <i className={`size-1.5 shrink-0 rounded-full ${titik}`} />}{ket}</span></span>
      <span className={`leading-none font-bold tracking-[-0.03em] whitespace-nowrap ${nilai.length > 10 ? 'text-lg' : 'text-[22px]'}`}><span>{nilai}</span>{satuan && <span className="text-[13px] font-medium tracking-normal text-soft"> {satuan}</span>}</span>
    </>
  )
  return <li className="flex flex-1 border-b border-line last:border-0">{typeof ke === 'string' ? <a href={ke} className={kelas}>{isi}</a> : <button className={kelas} onClick={ke}>{isi}</button>}</li>
}

/** Satu pemberitahuan: gambar di kiri, kalimat pertama tebal. */
const Kabar = ({ gambar, warna, children }: { gambar: string; warna: string; children: ReactNode }) => (
  <p className="flex items-center gap-3 px-4 py-3 text-sm leading-snug md:px-5"><span className={`grid size-8 shrink-0 place-items-center rounded-lg ${warna}`}><Ikon d={gambar} t={2} /></span><span>{children}</span></p>
)

export function HalHitung() {
  const { meja, kerja: k, hasil: h, hargaBaru, setMeja, ubah, cetak, bagikanTeks, kabari } = useAplikasi()
  const [dialog, setDialog] = useState<'simpan' | 'baru' | null>(null)
  const formula = useLiveQuery(async () => (meja.formulaId ? await db.formula.get(meja.formulaId) : undefined), [meja.formulaId])
  const fase = faseUntuk(k)
  const baru = T[k.a].f[k.f]
  const manual = k.mode === 'manual'
  const contoh = adaHargaContoh(h)
  const lama = acuanLama(k)
  const minggu = lama && k.acuan !== 2 ? undefined : MINGGU[k.a]?.[k.f] // umur fase acuan 2 sama dengan sekarang
  const gagal = h.nutrisi.filter((n) => !n.ok)
  const ragu = h.nutrisi.some((n) => n.belumVerifikasi)
  const akhirKalimat = h.pesan.indexOf('. ') + 1 || h.pesan.length
  const nolHarga = h.on.filter((b) => !(b.rp > 0))
  const beda = k.b.filter((b) => b.on && hargaBaru[b.id] !== undefined && hargaBaru[b.id] !== b.rp)

  // Seperti versi 1: ganti fase mengembalikan target, jumlah makan, dan batas bawaan
  const pilihFase = (a: JenisTernak, f: number) => ubah((x) => {
    const p = T[a].f[f]
    return {
      ...x, a, f, t: [...p[1]], gram: p[2], mode: 'auto', kg: {}, acuan: VERSI_ACUAN, minggu: undefined,
      ...(a === x.a ? {} : { strain: undefined, strainSendiri: undefined }),
      b: x.b.map((b) => { const o = B0.find((y) => y[0] === b.id); return o ? { ...b, max: o[4][p[3]] } : b }),
    }
  })
  // Nutrisi sama di seluruh fase, jadi memilih minggu hanya mengganti jumlah makan
  const pilihMinggu = (m: number) => ubah((x) => ({ ...x, minggu: m || undefined, gram: minggu?.find(([y]) => y === m)?.[1] ?? baru[2] }))
  const keManual = () => ubah((x) => ({ ...x, mode: 'manual', kg: Object.fromEntries(h.on.map((b, i) => [b.id, +((h.pct[i] * h.total) / 100).toFixed(4)])) }))
  const simpanPerubahan = async () => {
    try {
      await db.formula.update(meja.formulaId!, { isi: k, diubah: new Date().toISOString() })
      setMeja({ ...meja, kotor: false })
      kabari('Perubahan tersimpan.')
    } catch { kabari('Gagal menyimpan. Periksa sisa memori HP.') }
  }
  const simpanBaru = async (nama: string) => {
    setDialog(null)
    try {
      const formulaId = await tambahFormula(nama, k)
      setMeja({ ...meja, formulaId, kotor: false })
      kabari('Formula tersimpan di HP ini.')
    } catch { kabari('Gagal menyimpan. Periksa sisa memori HP.') }
  }

  return (
    <>
      <header className="lebar flex flex-wrap items-center gap-x-2.5 gap-y-3 pt-5 md:pt-6">
        <Logo className="h-10 w-[35px] shrink-0 text-merek md:hidden" />
        <div className="min-w-0 flex-1">
          <h1 className="text-[22px] md:text-2xl">Dasbor ransum</h1>
          <p className={`mt-0.5 text-sm leading-snug text-soft [overflow-wrap:anywhere] ${formula ? '' : 'hidden md:block'}`}>
            {formula ? <>Formula terbuka: <b className="text-ink">{formula.nama}</b>{meja.kotor ? ' (ada perubahan belum disimpan)' : ''}</>
              : [[T[k.a].n, k.strain].filter(Boolean).join(' '), fase[0].split(', ')[0], k.minggu ? namaMinggu(k.minggu) : fase[0].split(', ')[1]].join(' · ')}
          </p>
        </div>
        <button className="tombol gap-2 px-3 text-[15px]" aria-label="Salin untuk WhatsApp" disabled={!!h.galat} onClick={() => bagikanTeks(teksFormula(k, h, formula?.nama))}><Ikon d={GAMBAR.salin} /><span className="hidden lg:inline">Salin</span></button>
        <button className="tombol gap-2 px-3 text-[15px]" aria-label="Cetak atau PDF" disabled={!!h.galat} onClick={() => cetak(<LembarFormula kerja={k} hasil={h} nama={formula?.nama} />, formula?.nama ?? judul(k))}><Ikon d={GAMBAR.cetak} /><span className="hidden lg:inline">Cetak</span></button>
        {(!formula || meja.kotor) && (
          <button className="tombol utama w-full gap-2 text-[15px] whitespace-nowrap md:w-auto" onClick={() => (formula ? void simpanPerubahan() : setDialog('simpan'))}><Ikon d={GAMBAR.simpan} />{formula ? 'Simpan perubahan' : 'Simpan formula'}</button>
        )}
      </header>

      <div className="lebar mt-4 grid gap-3">
        <section className="panel overflow-hidden p-0! [&>p]:border-t [&>p]:border-line [&>p]:px-4 [&>p]:py-2.5 [&>p]:text-sm [&>p]:text-soft md:[&>p]:px-5">
          <div className="flex items-center justify-between gap-3 px-3.5 py-3 md:px-5"><h2 className="text-[17px]">Data ternak</h2><span className="text-[13px] text-soft">Tekan untuk mengubah</span></div>
          <div className="grid grid-cols-2 gap-px border-t border-line bg-line min-[1100px]:grid-cols-[1fr_1fr_1.3fr_1.1fr]">
            <Pilih label="Jenis unggas" teks={T[k.a].n} nilai={k.a} onUbah={(a) => pilihFase(a as JenisTernak, FASE_AWAL[a as JenisTernak])}>
              {(Object.keys(T) as JenisTernak[]).map((a) => <option key={a} value={a}>{T[a].n}</option>)}
            </Pilih>
            <Pilih label={LABEL_STRAIN[k.a]} teks={k.strain || 'Belum dipilih'} nilai={k.strainSendiri ? '*' : k.strain ?? ''}
              onUbah={(s) => ubah((x) => ({ ...x, strain: s === '*' ? '' : s || undefined, strainSendiri: s === '*' || undefined }))}
              tulis={k.strainSendiri && <input aria-label="Tulis nama jenisnya" placeholder="Tulis namanya" className="pr-14!" maxLength={40} value={k.strain ?? ''} onChange={(e) => { const strain = e.target.value; ubah((x) => ({ ...x, strain })) }} />}>
              <option value="">Belum dipilih atau campuran</option>
              {STRAIN[k.a].map(([kelompok, isi]) => (
                <optgroup key={kelompok} label={kelompok}>{isi.map((s) => <option key={s.n} value={s.n}>{s.n}</option>)}</optgroup>
              ))}
              <option value="*">Lainnya, tulis sendiri</option>
            </Pilih>
            <Pilih label="Fase umur" className={minggu ? '' : 'col-span-2'} teks={fase[0]} nilai={lama ? 'lama' : k.f} onUbah={(f) => pilihFase(k.a, +f)}>
              {lama && <option value="lama">{fase[0]} (acuan lama)</option>}
              {URUTAN[k.a].map((i) => <option key={i} value={i}>{T[k.a].f[i][0]}</option>)}
            </Pilih>
            {minggu && (
              <Pilih label="Umur per minggu" teks={k.minggu ? namaMinggu(k.minggu) : 'Semua minggu'} nilai={k.minggu ?? 0} onUbah={(m) => pilihMinggu(+m)}>
                <option value={0}>Semua minggu ({ringkas(baru[2])} gram)</option>
                {minggu.map(([m, g]) => <option key={m} value={m}>{namaMinggu(m)} ({g} gram)</option>)}
              </Pilih>
            )}
            <Angka petak label="Jumlah ternak (ekor)" ribuan nilai={k.ekor} onUbah={(ekor) => ubah((x) => ({ ...x, ekor }))} />
            <Angka petak label="Makan per ekor (gram/hari)" ribuan nilai={k.gram} onUbah={(gram) => ubah((x) => ({ ...x, gram }))} />
            {manual
              ? <div className="petak"><span>Sekali campur</span><span className="isi">{nf(h.total, 2)}<i>kg<span className="hidden md:inline">, dari takaran</span></i></span></div>
              : <Angka petak label="Sekali campur (kg)" ribuan nilai={k.batch} onUbah={(batch) => ubah((x) => ({ ...x, batch }))} />}
            <div className="petak bg-isian" data-testid="total-makan"><span>Total makan per hari</span><span className="isi">{nf(h.perHari, 1)} kg</span></div>
          </div>
          {keteranganStrain(k.a, k.strain) && <p>{keteranganStrain(k.a, k.strain)}</p>}
        </section>

        <div className={`panel grid divide-y divide-line p-0! min-[1100px]:auto-cols-fr min-[1100px]:grid-flow-col min-[1100px]:divide-x min-[1100px]:divide-y-0 ${h.memenuhi && !ragu && !h.tinggiKalsium ? 'sr-only' : ''}`}>
          <div role="status" data-testid="status" className={h.memenuhi && !ragu ? 'sr-only' : 'grid'}>
            <Kabar {...(h.memenuhi ? { gambar: GAMBAR.centang, warna: 'bg-isian text-ok' } : { gambar: GAMBAR.awas, warna: 'bg-red-muda text-red' })}><b>{h.pesan.slice(0, akhirKalimat)}</b>{h.pesan.slice(akhirKalimat)}{h.memenuhi && ragu && ' Sebagian target adalah acuan umum dan belum terverifikasi.'}</Kabar>
          </div>
          {h.tinggiKalsium && <Kabar gambar={GAMBAR.awas} warna="bg-tanda text-aksen"><b>Tinggi kalsium.</b> {LARANGAN_KALSIUM}</Kabar>}
        </div>

        <div className="grid gap-3 min-[1100px]:grid-cols-[minmax(0,0.82fr)_minmax(0,1.18fr)]">
          <section aria-label="Hasil hitungan" className="panel flex flex-col pb-1!">
            <h2 className="text-[17px]">Hasil hitungan</h2>
            <ul className="mt-1 flex flex-1 flex-col">
              <Angkanya gambar={GAMBAR.dompet} nama="Biaya pakan" nilai={h.galat ? '–' : rupiah(h.rp)} satuan="/kg" ke="#/bahan" ket={h.galat ? 'Belum bisa dihitung' : contoh ? 'Masih harga contoh' : 'Memakai harga Anda'} titik={contoh ? 'bg-aksen' : undefined} />
              <Angkanya gambar={GAMBAR.karung} nama="Kebutuhan pakan" nilai={nf(h.perHari, 1)} satuan="kg/hari" ke="#/belanja" ket={`${nf(k.ekor)} ekor × ${ringkas(k.gram)} gram`} />
              <Angkanya gambar={GAMBAR.kalender} nama="Biaya harian" nilai={h.galat ? '–' : rupiah(h.perHari * h.rp)} ke="#/belanja" ket={h.galat ? 'untuk semua ternak' : `${rupiah((k.gram / 1000) * h.rp)} per ekor`} />
              <Angkanya gambar={GAMBAR.sasaran} nama="Target nutrisi" nilai={h.galat ? '–' : String(h.nutrisi.length - gagal.length)} satuan={`dari ${h.nutrisi.length}`} ke={() => document.getElementById('nutrisi')?.scrollIntoView({ block: 'start' })}
                ket={h.galat ? 'Belum bisa dihitung' : !gagal.length ? 'Semua nutrisi cukup' : gagal.length > 2 ? `${gagal.length} nutrisi belum sesuai` : gagal.map((n) => `${NN[n.k][0]} ${n.ket}`).join(', ')} titik={h.galat ? undefined : gagal.length ? 'bg-red' : 'bg-ok'} />
            </ul>
          </section>
          <section className="panel flex flex-col">
            <h2 className="text-[17px]">{minggu ? 'Jumlah makan per minggu' : 'Isi campuran'}</h2>
            <p className="text-sm text-soft">{minggu ? 'gram per ekor per hari' : h.galat ? 'Belum bisa dihitung' : `untuk ${nf(h.total, 2)} kg`}</p>
            {minggu ? <GrafikMakan a={k.a} f={k.f} minggu={k.minggu} /> : !h.galat && <div className="mt-3"><Komposisi hasil={h} /></div>}
            <p className="mt-3 text-[13px] text-balance text-soft empty:hidden">
              {minggu && <>{k.minggu && (k.minggu === MINGGU_AKHIR ? `Umur ${k.minggu * 7 - 6} hari ke atas. ` : `Umur ${k.minggu * 7 - 6}–${k.minggu * 7} hari. `)}Target nutrisi sama selama fase ini. Sumber: {SUMBER_MAKAN}</>}
              {!minggu && k.gram === fase[2] && <>Jumlah makan bawaan adalah acuan umum. <TandaRagu /></>}
            </p>
          </section>
        </div>
      </div>

      <div className="lebar mt-3 grid gap-3 empty:hidden">
        {beda.length > 0 && (
          <div className="panel">
            <p>Harga {beda.map((b) => b.n).join(', ')} di sini berbeda dari harga terakhir yang Anda catat.</p>
            <button className="tombol mt-2" onClick={() => ubah((x) => ({ ...x, b: x.b.map((b) => (hargaBaru[b.id] !== undefined ? { ...b, rp: hargaBaru[b.id], contoh: false } : b)) }))}>Pakai harga terbaru</button>
          </div>
        )}
        {lama && (
          <div className="panel">
            <p>Formula ini masih memakai acuan lama: {fase[0]}. Acuan sudah diperbarui. Yang paling dekat sekarang: {baru[0]}. Periksa dulu umur ternak Anda, atau pilih fase lain di atas.</p>
            <button className="tombol mt-2" onClick={() => ubah((x) => ({ ...x, t: [...baru[1]], gram: x.minggu ? x.gram : baru[2], acuan: VERSI_ACUAN }))}>Pakai target baru</button>
          </div>
        )}
        {minggu && !lama && makanLama(k) && (
          <div className="panel">
            <p>Acuan jumlah makan ayam kampung sudah diperbarui. Isian Anda masih {ringkas(k.gram)} gram, acuan baru {ringkas(makanAcuan(k))} gram per ekor per hari.</p>
            <button className="tombol mt-2" onClick={() => ubah((x) => ({ ...x, gram: makanAcuan(x) }))}>Pakai jumlah makan baru</button>
          </div>
        )}
        {nolHarga.length > 0 && <p className="awas">Harga belum diisi: {nolHarga.map((b) => b.n).join(', ')}. Biaya belum benar.</p>}
      </div>

      <section className="lebar grid gap-3 pt-3 pb-4">
        <div className="panel">
          <div className="flex flex-wrap items-center justify-between gap-x-4 gap-y-3">
            <div className="min-w-0 flex-1 basis-60">
              <h2 className="text-[17px]">Takaran campuran</h2>
              <p className="text-sm text-balance text-soft">{manual ? `Ketik kg setiap bahan. Total sekarang ${nf(h.total, 2)} kg.` : `Dihitung ulang setiap kali harga, bahan, atau target berubah. Total ${nf(h.total)} kg.`}</p>
            </div>
            <div className="segmen w-full md:w-auto" role="group" aria-label="Cara menghitung">
              <button aria-pressed={!manual} onClick={() => manual && ubah((x) => ({ ...x, mode: 'auto' }))}>Otomatis termurah</button>
              <button aria-pressed={manual} onClick={() => !manual && keManual()}>Atur sendiri</button>
            </div>
          </div>
          {(manual || !h.galat) && <Takaran kerja={k} hasil={h} contoh={contoh} onKg={(id, kg) => ubah((x) => ({ ...x, kg: { ...x.kg, [id]: kg } }))} />}
          {(formula || meja.kotor) && (
            <div className="mt-3 grid gap-2 md:flex">
              {formula && <button className="tombol" onClick={() => setDialog('simpan')}>Simpan sebagai baru</button>}
              <button className="tombol" onClick={() => setDialog('baru')}>Mulai formula baru</button>
            </div>
          )}
        </div>
        <div className="panel scroll-mt-4" id="nutrisi">
          <h2 className="text-[17px]">Nutrisi dibanding target</h2>
          {!h.galat && <><p className="text-sm text-soft">Titik harus berada di bagian hijau.</p><Nutrisi hasil={h} /></>}
          <div className="mt-2 grid items-start dua:grid-cols-[1fr_auto]">
            <details className="open:dua:col-span-2">
              <summary className="font-bold">Ubah target nutrisi</summary>
              <div className="grid grid-cols-2 items-end gap-2.5">
                {k.t.map((v, i) => <Angka key={i} label={LABEL_TARGET[i]} ribuan={i === 1} nilai={v} onUbah={(y) => ubah((x) => ({ ...x, t: x.t.map((z, j) => (j === i ? y : z)) }))} />)}
              </div>
              {k.t[3] > k.t[4] && <p className="awas mt-2">Kalsium minimum lebih besar dari maksimum.</p>}
              <button className="tombol mt-3" onClick={() => ubah((x) => ({ ...x, t: [...fase[1]] }))}>Kembalikan target</button>
            </details>
            <a href="#/panduan" className="tautan">Cara mencampur dan keamanan bahan</a>
          </div>
          <p className="mt-1.5 text-sm text-soft">Sumber target: <Utuh>{fase[4]}</Utuh>{lama ? ' (acuan lama)' : ''}{k.t.some((v, i) => v !== fase[1][i]) ? ` Diubah sendiri: ${LABEL_TARGET.filter((_, i) => k.t[i] !== fase[1][i]).map((l, _, s) => (s.length ? l.replace(/ \(.*/, '').toLowerCase() : '')).join(', ')} (semula ${k.t.flatMap((v, i) => (v !== fase[1][i] ? [ringkas(fase[1][i])] : [])).join('; ')}).` : ''} <Utuh>{catatanTernak(k)}</Utuh></p>
        </div>
      </section>
      {dialog === 'simpan' && <Nama judul="Simpan formula" awal={formula ? `${formula.nama} 2` : judul(k)} onSimpan={(n) => void simpanBaru(n)} onTutup={() => setDialog(null)} />}
      {dialog === 'baru' && (
        <Yakin judul="Mulai formula baru?" ya="Mulai baru" onTutup={() => setDialog(null)}
          isi={meja.kotor ? 'Perubahan yang belum disimpan akan hilang. Formula yang sudah tersimpan tidak berubah.' : 'Formula yang sudah tersimpan tidak berubah.'}
          onYa={() => { setMeja(mejaAwal()); setDialog(null); scrollTo(0, 0) }} />
      )}
    </>
  )
}
