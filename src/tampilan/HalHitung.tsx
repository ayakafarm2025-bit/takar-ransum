import { useLiveQuery } from 'dexie-react-hooks'
import { useState, type ReactNode } from 'react'
import { berat, nf, ringkas, rupiah } from '../lib/format'
import { acuanLama, B0, FASE_AWAL, faseUntuk, MINGGU, MINGGU_AKHIR, makanAcuan, makanLama, namaMinggu, SUMBER_MAKAN, T, URUTAN, VERSI_ACUAN, type JenisTernak } from '../mesin/data'
import { adaHargaContoh, judul, PERINGATAN_KALSIUM, teksFormula } from '../mesin/ringkas'
import { catatanTernak, keteranganStrain, LABEL_STRAIN, STRAIN } from '../mesin/strain'
import { db, mejaAwal, tambahFormula } from '../simpan/db'
import { Angka, Centang, Nama, TandaContoh, TandaRagu, Yakin } from './Dasar'
import { GrafikMakan } from './GrafikMakan'
import { Komposisi } from './Komposisi'
import { useAplikasi } from './konteks'
import { Logo } from './Logo'
import { LembarFormula } from './LembarCetak'
import { Nutrisi } from './Nutrisi'

const LABEL_TARGET = ['Protein min (%)', 'Energi min (kkal/kg)', 'Serat maks (%)', 'Kalsium min (%)', 'Kalsium maks (%)', 'Fosfor tersedia min (%)', 'Lisin min (%)', 'Metionin min (%)']

const TAUT = 'mt-auto inline-flex min-h-11 cursor-pointer items-center gap-1.5 self-start pt-1 text-left text-[15px] font-medium text-soft hover:text-ink'
const Panah = () => <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className="shrink-0" aria-hidden="true"><path d="M5 12h14M13 6l6 6-6 6" /></svg>

function Kartu({ gambar, judul, ket, nilai, catatan, besar = false, className = '', children }: { gambar: string; judul: string; ket: string; nilai: string; catatan: ReactNode; besar?: boolean; className?: string; children: ReactNode }) {
  return (
    <div className={`panel flex flex-col pb-2 md:pb-2.5 xl:pb-3 ${className}`}>
      <div className="flex items-center gap-3">
        <span className={`size-10 shrink-0 place-items-center rounded-xl bg-isian text-aksen ${besar ? 'grid' : 'hidden dua:grid'}`}><svg width="21" height="21" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d={gambar} /></svg></span>
        <div className="min-w-0 leading-tight"><h2 className="text-[15.5px] tracking-normal">{judul}</h2><p className="mt-0.5 text-[13.5px] text-soft">{ket}</p></div>
      </div>
      <p className={`mt-3 leading-none font-bold tracking-[-0.03em] tabular-nums [overflow-wrap:anywhere] ${besar ? 'text-[42px] md:text-[34px]' : nilai.length > 10 ? 'text-lg md:text-2xl' : 'text-[23px] md:text-[34px]'}`}>{nilai}</p>
      <div className="mt-2 text-sm font-semibold">{catatan}</div>
      {children}
    </div>
  )
}

export function HalHitung() {
  const { meja, kerja: k, hasil: h, hargaBaru, setMeja, ubah, cetak, bagikanTeks, kabari } = useAplikasi()
  const [dialog, setDialog] = useState<'simpan' | 'baru' | null>(null)
  const formula = useLiveQuery(async () => (meja.formulaId ? await db.formula.get(meja.formulaId) : undefined), [meja.formulaId])
  const [pilihGrafik, setPilihGrafik] = useState<'makan' | 'campuran'>('makan')
  const fase = faseUntuk(k)
  const baru = T[k.a].f[k.f]
  const manual = k.mode === 'manual'
  const contoh = adaHargaContoh(h)
  const lama = acuanLama(k)
  const minggu = lama && k.acuan !== 2 ? undefined : MINGGU[k.a]?.[k.f] // umur fase acuan 2 sama dengan sekarang
  const gramMinggu = minggu?.find(([m]) => m === k.minggu)?.[1]
  const grafik = minggu ? pilihGrafik : 'campuran'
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
      <header className="lebar flex flex-wrap items-center gap-x-4 gap-y-3 pt-5 md:pt-7">
        <Logo className="h-10 w-[35px] shrink-0 text-merek md:hidden" />
        <div className="min-w-0 flex-1 basis-52">
          <h1 className="text-[26px] md:text-[28px]">Dasbor ransum</h1>
          <p className="mt-0.5 text-sm text-soft [overflow-wrap:anywhere]">
            {formula ? <>Formula terbuka: <b className="text-ink">{formula.nama}</b>{meja.kotor ? ' (ada perubahan belum disimpan)' : ''}</> : [T[k.a].n, k.strain].filter(Boolean).join(', ')}
          </p>
        </div>
        {(!formula || meja.kotor) && (
          <button className="tombol utama w-full whitespace-nowrap md:w-auto" onClick={() => (formula ? void simpanPerubahan() : setDialog('simpan'))}>{formula ? 'Simpan perubahan' : 'Simpan formula'}</button>
        )}
      </header>

      <section aria-label="Hasil hitungan" className="lebar mt-4 grid grid-cols-2 gap-3 md:mt-5 md:grid-cols-3 md:gap-3.5">
        <Kartu className="bara col-span-2 md:col-span-1" gambar="M3 7h18v13H3zM3 7l3-3h12v3M16 13.5h2" judul="Biaya pakan" ket="per kg campuran" nilai={h.galat ? '–' : rupiah(h.rp)} besar
          catatan={h.memenuhi ? <span className="flex items-center gap-1.5"><Centang />Target nutrisi terpenuhi</span> : 'Belum memenuhi target'}>
          <button className={TAUT} onClick={() => document.getElementById('nutrisi')?.scrollIntoView({ block: 'start' })}>Lihat nutrisi<Panah /></button>
        </Kartu>
        <Kartu gambar="M5 8h14l1.5 12h-17zM9 8a3 3 0 0 1 6 0" judul="Kebutuhan pakan" ket="untuk satu hari" nilai={nf(h.perHari, 1) + ' kg'}
          catatan={<span className="font-medium text-soft">{nf(k.ekor)} ekor × {ringkas(k.gram)} gram</span>}>
          <a className={TAUT} href="#/belanja">Daftar belanja<Panah /></a>
        </Kartu>
        <Kartu gambar="M4 20V10M10 20V4M16 20v-8M21 20H3" judul="Biaya harian" ket="untuk semua ternak" nilai={h.galat ? '–' : rupiah(h.perHari * h.rp)}
          catatan={contoh ? <span className="text-aksen">Masih memakai harga contoh</span> : <span className="font-medium text-soft">Memakai harga Anda</span>}>
          <a className={TAUT} href="#/bahan">{contoh ? 'Isi harga Anda' : 'Lihat harga'}<Panah /></a>
        </Kartu>
      </section>

      <div className="lebar mt-3 grid gap-3 md:mt-3.5">
        <div role="status" data-testid="status">
          {h.memenuhi
            ? <p className={h.nutrisi.some((n) => n.belumVerifikasi) ? 'text-sm text-soft' : 'sr-only'}>{h.pesan}{h.nutrisi.some((n) => n.belumVerifikasi) && ' Sebagian target adalah acuan umum dan belum terverifikasi.'}</p>
            : <p className="awas">{h.pesan}</p>}
        </div>
        {h.tinggiKalsium && <p className="awas">{PERINGATAN_KALSIUM}</p>}
      </div>

      <section className="lebar mt-3 grid gap-3 md:mt-3.5 md:gap-3.5 dua:grid-cols-[minmax(0,0.86fr)_minmax(0,1.14fr)]">
        <div className="panel">
          <h2>Data ternak</h2>
          <p className="text-sm text-soft">Tekan kotak untuk mengubah</p>
          <div className="mt-3.5 grid grid-cols-2 gap-2.5">
            <label className="ubin col-span-2 min-[1100px]:col-span-1 [&_select]:text-base">Jenis unggas
              <select value={k.a} onChange={(e) => { const a = e.target.value as JenisTernak; pilihFase(a, FASE_AWAL[a]) }}>
                {(Object.keys(T) as JenisTernak[]).map((a) => <option key={a} value={a}>{T[a].n}</option>)}
              </select>
            </label>
            <Angka ubin className="col-span-2 min-[1100px]:col-span-1" label="Jumlah ternak (ekor)" ribuan nilai={k.ekor} onUbah={(ekor) => ubah((x) => ({ ...x, ekor }))} />
            <label className="ubin col-span-2">Fase umur
              <select value={lama ? 'lama' : k.f} onChange={(e) => pilihFase(k.a, +e.target.value)}>
                {lama && <option value="lama">{fase[0]} (acuan lama)</option>}
                {URUTAN[k.a].map((i) => <option key={i} value={i}>{T[k.a].f[i][0]}</option>)}
              </select>
            </label>
            {minggu && (
              <label className="ubin col-span-2">Umur per minggu
                <select value={k.minggu ?? 0} onChange={(e) => pilihMinggu(+e.target.value)}>
                  <option value={0}>Semua minggu ({ringkas(baru[2])} gram)</option>
                  {minggu.map(([m, g]) => <option key={m} value={m}>{namaMinggu(m)} ({g} gram)</option>)}
                </select>
              </label>
            )}
            <Angka ubin label="Makan (gram/ekor/hari)" ribuan nilai={k.gram} onUbah={(gram) => ubah((x) => ({ ...x, gram }))} />
            <div className="ubin cursor-default bg-transparent" data-testid="total-makan">
              <span>Total makan per hari <span className="hidden min-[1100px]:block">(dihitung otomatis)</span></span>
              <b className="mt-1 flex min-h-11 items-center text-lg tracking-tight text-ink">{nf(h.perHari, 1)} kg</b>
            </div>
            {!manual && <Angka ubin className="col-span-2" label="Sekali campur (kg)" ribuan nilai={k.batch} onUbah={(batch) => ubah((x) => ({ ...x, batch }))} />}
            <label className="ubin col-span-2">{LABEL_STRAIN[k.a]}
              <select value={k.strainSendiri ? '*' : k.strain ?? ''}
                onChange={(e) => { const s = e.target.value; ubah((x) => ({ ...x, strain: s === '*' ? '' : s || undefined, strainSendiri: s === '*' || undefined })) }}>
                <option value="">Belum dipilih atau campuran</option>
                {STRAIN[k.a].map(([kelompok, isi]) => (
                  <optgroup key={kelompok} label={kelompok}>{isi.map((s) => <option key={s.n} value={s.n}>{s.n}</option>)}</optgroup>
                ))}
                <option value="*">Lainnya, tulis sendiri</option>
              </select>
            </label>
            {k.strainSendiri && (
              <label className="ubin col-span-2">Tulis nama jenisnya
                <input maxLength={40} value={k.strain ?? ''} onChange={(e) => { const strain = e.target.value; ubah((x) => ({ ...x, strain })) }} />
              </label>
            )}
          </div>
          {[keteranganStrain(k.a, k.strain), catatanTernak(k)].map((t) => t && <p key={t} className="mt-2 text-sm text-soft">{t}</p>)}
        </div>
        <div className="panel flex flex-col">
          <div className="flex flex-wrap items-center justify-between gap-x-4 gap-y-2">
            <div className="min-w-0">
              <h2>{grafik === 'makan' ? 'Jumlah makan per minggu' : 'Isi campuran'}</h2>
              <p className="text-sm text-soft">{grafik === 'makan' ? 'gram per ekor per hari' : `untuk ${nf(h.total, 2)} kg`}</p>
            </div>
            {minggu && (
              <div className="pilihan grid-cols-2" role="group" aria-label="Isi grafik">
                <button className="tombol" aria-pressed={grafik === 'makan'} onClick={() => setPilihGrafik('makan')}>Makan</button>
                <button className="tombol" aria-pressed={grafik === 'campuran'} onClick={() => setPilihGrafik('campuran')}>Campuran</button>
              </div>
            )}
          </div>
          {grafik === 'makan' ? <GrafikMakan a={k.a} f={k.f} minggu={k.minggu} /> : !h.galat && <div className="mt-3"><Komposisi hasil={h} /></div>}
          <div className="mt-3 text-sm text-soft">
            {gramMinggu !== undefined && k.minggu && (
              <p>{k.minggu === MINGGU_AKHIR ? `Umur ${k.minggu * 7 - 6} hari ke atas.` : `Umur ${k.minggu * 7 - 6}–${k.minggu * 7} hari.`} Yang berubah tiap minggu adalah jumlah makan. Target nutrisi sama selama fase ini.</p>
            )}
            {minggu && k.gram === makanAcuan(k) && <p>Jumlah makan: {SUMBER_MAKAN}</p>}
            {!minggu && k.gram === fase[2] && <p>Jumlah makan bawaan adalah acuan umum. <TandaRagu /></p>}
          </div>
        </div>
      </section>

      <div className="lebar mt-4 grid gap-3 empty:hidden">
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

      <section className="lebar grid gap-3 pt-3 pb-4 md:gap-3.5 md:pt-3.5">
        <div className="panel">
          <div className="flex flex-wrap items-center justify-between gap-x-4 gap-y-3">
            <div className="min-w-0 flex-1 basis-60">
              <h2>Takaran campuran</h2>
              <p className="text-sm text-soft">{manual ? `Ketik kg setiap bahan. Total sekarang ${nf(h.total, 2)} kg.` : `Dihitung ulang setiap kali harga, bahan, atau target berubah. Total ${nf(h.total)} kg.`}</p>
            </div>
            <div className="pilihan w-full grid-cols-2 md:w-auto" role="group" aria-label="Cara menghitung">
              <button className="tombol" aria-pressed={!manual} onClick={() => manual && ubah((x) => ({ ...x, mode: 'auto' }))}>Otomatis termurah</button>
              <button className="tombol" aria-pressed={manual} onClick={() => !manual && keManual()}>Atur sendiri</button>
            </div>
          </div>
          {(manual || !h.galat) && (
            <table className="mt-2 w-full tabular-nums [&_td]:border-b [&_td]:border-line [&_td]:py-2.5 [&_td]:pl-2 [&_td]:text-right [&_td:first-child]:pl-0 [&_td:first-child]:text-left [&_th]:border-b [&_th]:border-line [&_th]:py-2 [&_th]:pl-2 [&_th]:text-right [&_th]:text-sm [&_th]:font-medium [&_th]:text-soft [&_th:first-child]:pl-0 [&_th:first-child]:text-left [&_tfoot_td]:border-0">
              <thead><tr><th>Bahan</th><th className="hidden md:table-cell">Persen</th><th>{manual ? 'Kg' : 'Berat'}</th><th className="hidden md:table-cell">Harga per kg</th><th>Biaya (Rp)</th></tr></thead>
              <tbody>
                {h.on.map((b, i) => (manual || h.pct[i] > 0.0004) && (
                  <tr key={b.id}>
                    <td className="[overflow-wrap:anywhere]">
                      <div className="flex gap-2.5">
                        <i className="mt-1.5 size-3 shrink-0 rounded-full" style={{ background: b.c }} />
                        <div className="min-w-0"><span className="font-medium">{b.n}</span><div className="text-sm text-soft md:hidden">{nf(h.pct[i], 2)}%{b.contoh && <> <TandaContoh /></>}</div></div>
                      </div>
                    </td>
                    <td className="hidden md:table-cell">{nf(h.pct[i], 2)}%</td>
                    <td className={manual ? 'w-28' : 'whitespace-nowrap font-medium'}>
                      {manual ? <Angka tampilLabel={false} label={`Kg ${b.n}`} ribuan nilai={k.kg[b.id] || 0} onUbah={(x) => ubah((y) => ({ ...y, kg: { ...y.kg, [b.id]: x } }))} /> : berat((h.pct[i] * h.total) / 100)}
                    </td>
                    <td className="hidden whitespace-nowrap md:table-cell">{b.contoh && <><TandaContoh /> </>}{nf(b.rp)}</td>
                    <td>{nf((h.pct[i] / 100) * h.total * b.rp)}</td>
                  </tr>
                ))}
              </tbody>
              {!h.galat && <tfoot><tr className="font-bold"><td>Total <span className="text-sm font-normal text-soft"><span data-testid="total-persen">{nf(h.pct.reduce((a, b) => a + b, 0), 2)}</span>%</span></td><td className="hidden md:table-cell" /><td className="whitespace-nowrap">{nf(h.total, 2)}{manual ? '' : ' kg'}</td><td className="hidden md:table-cell" /><td>{nf(h.total * h.rp)}</td></tr></tfoot>}
            </table>
          )}
          <div className="mt-4 grid grid-cols-2 gap-2 md:flex md:flex-wrap">
            <button className="tombol px-2 md:px-4" disabled={!!h.galat} onClick={() => bagikanTeks(teksFormula(k, h, formula?.nama))}>Salin untuk WhatsApp</button>
            <button className="tombol px-2 md:px-4" disabled={!!h.galat} onClick={() => cetak(<LembarFormula kerja={k} hasil={h} nama={formula?.nama} />, formula?.nama ?? judul(k))}>Cetak atau PDF</button>
            {formula && <button className="tombol col-span-2" onClick={() => setDialog('simpan')}>Simpan sebagai baru</button>}
            {(formula || meja.kotor) && <button className="tombol col-span-2" onClick={() => setDialog('baru')}>Mulai formula baru</button>}
          </div>
        </div>
        <div className="panel scroll-mt-4" id="nutrisi">
          <h2>Nutrisi dibanding target</h2>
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
          <p className="mt-1.5 text-sm text-soft">Sumber target: {fase[4]}{lama ? ' (acuan lama)' : ''}{k.t.some((v, i) => v !== fase[1][i]) ? ` Diubah sendiri: ${LABEL_TARGET.filter((_, i) => k.t[i] !== fase[1][i]).map((l, _, s) => (s.length ? l.replace(/ \(.*/, '').toLowerCase() : '')).join(', ')} (semula ${k.t.flatMap((v, i) => (v !== fase[1][i] ? [ringkas(fase[1][i])] : [])).join('; ')}).` : ''}</p>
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
