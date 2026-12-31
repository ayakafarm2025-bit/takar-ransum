import { useLiveQuery } from 'dexie-react-hooks'
import { useState } from 'react'
import { berat, nf, ringkas, rupiah } from '../lib/format'
import { acuanLama, B0, FASE_AWAL, faseUntuk, MINGGU, MINGGU_AKHIR, namaMinggu, sumberMakan, T, URUTAN, VERSI_ACUAN, type JenisTernak } from '../mesin/data'
import { adaHargaContoh, judul, PERINGATAN_KALSIUM, teksFormula } from '../mesin/ringkas'
import { catatanTernak, keteranganStrain, LABEL_STRAIN, STRAIN } from '../mesin/strain'
import { db, mejaAwal, tambahFormula } from '../simpan/db'
import { Angka, Centang, Nama, TandaContoh, TandaRagu, Yakin } from './Dasar'
import { Komposisi } from './Komposisi'
import { useAplikasi } from './konteks'
import { Logo } from './Logo'
import { LembarFormula } from './LembarCetak'
import { Nutrisi } from './Nutrisi'

const LABEL_TARGET = ['Protein min (%)', 'Energi min (kkal/kg)', 'Serat maks (%)', 'Kalsium min (%)', 'Kalsium maks (%)', 'Fosfor tersedia min (%)', 'Lisin min (%)', 'Metionin min (%)']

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
  const gramMinggu = minggu?.find(([m]) => m === k.minggu)?.[1]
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
  const pilihMinggu = (m: number) => ubah((x) => ({ ...x, minggu: m || undefined, gram: minggu?.find(([y]) => y === m)?.[1] ?? fase[2] }))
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
      <header className="lebar flex items-center gap-3 pt-5 md:pt-8">
        <Logo className="h-10 w-[35px] shrink-0 text-merek md:hidden" />
        <div className="min-w-0">
          <h1>Takar Ransum Unggas</h1>
          <p className="mt-0.5 text-sm text-soft [overflow-wrap:anywhere]">
            {formula ? <>Formula terbuka: <b className="text-ink">{formula.nama}</b>{meja.kotor ? ' (ada perubahan belum disimpan)' : ''}</> : 'Ayaka Farm'}
          </p>
        </div>
      </header>
      <section className="pt-4 md:pt-6">
        <div className="lebar grid gap-4 dua:grid-cols-2 dua:items-start dua:gap-5">
          <div className="malam relative min-w-0 overflow-hidden rounded-2xl p-5 md:p-7 dua:col-span-2">
            <Logo className="pointer-events-none absolute -top-10 -right-14 h-[360px] w-[313px] text-white/4 md:right-0" />
            <div className="relative">
              <h2 className="text-base font-semibold tracking-normal text-soft">Hasil hitungan</h2>
              {!h.galat && (
                <dl className="mt-3 grid grid-cols-2 items-end gap-x-5 gap-y-5 md:grid-cols-[minmax(0,1.5fr)_minmax(0,1fr)_minmax(0,1fr)]">
                  {[[rupiah(h.rp), 'per kg pakan'], [nf(h.perHari, 1) + ' kg', 'kebutuhan per hari'], [rupiah(h.perHari * h.rp), 'biaya per hari']].map(([n, l], i) => (
                    <div key={l} className={`flex flex-col-reverse justify-end ${i ? 'border-t border-line pt-4 md:border-t-0 md:border-l md:pt-0 md:pl-5' : 'col-span-2 md:col-span-1'}`}><dt className="mt-1 text-sm text-soft">{l}</dt><dd className={`leading-none font-semibold tracking-[-0.03em] tabular-nums [overflow-wrap:anywhere] ${i ? (n.length > 12 ? 'md:text-xl' : 'text-xl min-[390px]:text-[23px]') : 'text-[52px] md:text-[60px]'}`}>{n}</dd></div>
                  ))}
                </dl>
              )}
              <div role="status" data-testid="status" className="mt-5 border-t border-line pt-4">
                {h.memenuhi
                  ? <p className="flex gap-2 font-semibold"><Centang />{h.pesan}</p>
                  : <p className="awas">{h.pesan}</p>}
                {h.memenuhi && h.nutrisi.some((n) => n.belumVerifikasi) && <p className="mt-1 text-sm text-soft">Sebagian target adalah acuan umum dan belum terverifikasi.</p>}
              </div>
              {h.tinggiKalsium && <p className="awas mt-3">{PERINGATAN_KALSIUM}</p>}
              {contoh && <p className="mt-1 text-sm text-soft">Biaya ini masih memakai <b className="text-ink">harga contoh</b>. <a className="tautan" href="#/bahan">Isi harga Anda</a></p>}
            </div>
          </div>
          <div className="panel">
            <h2>Data ternak</h2>
            <div className="pilihan mt-3 grid-cols-2" role="group" aria-label="Jenis unggas">
              {(Object.keys(T) as JenisTernak[]).map((a) => (
                <button key={a} className="tombol" aria-pressed={a === k.a} onClick={() => pilihFase(a, FASE_AWAL[a])}>{T[a].n}</button>
              ))}
            </div>
            <label className="mt-3 block text-sm font-medium">{LABEL_STRAIN[k.a]}
              <select className="kotak" value={k.strainSendiri ? '*' : k.strain ?? ''}
                onChange={(e) => { const s = e.target.value; ubah((x) => ({ ...x, strain: s === '*' ? '' : s || undefined, strainSendiri: s === '*' || undefined })) }}>
                <option value="">Belum dipilih atau campuran</option>
                {STRAIN[k.a].map(([kelompok, isi]) => (
                  <optgroup key={kelompok} label={kelompok}>{isi.map((s) => <option key={s.n} value={s.n}>{s.n}</option>)}</optgroup>
                ))}
                <option value="*">Lainnya, tulis sendiri</option>
              </select>
            </label>
            {k.strainSendiri && (
              <label className="mt-2 block text-sm font-medium">Tulis nama jenisnya
                <input className="kotak" maxLength={40} value={k.strain ?? ''} onChange={(e) => { const strain = e.target.value; ubah((x) => ({ ...x, strain })) }} />
              </label>
            )}
            {[keteranganStrain(k.a, k.strain), catatanTernak(k)].map((t) => t && <p key={t} className="mt-1 text-sm">{t}</p>)}
            <label className="mt-3 block text-sm font-medium">Fase
              <select className="kotak" value={lama ? 'lama' : k.f} onChange={(e) => pilihFase(k.a, +e.target.value)}>
                {lama && <option value="lama">{fase[0]} (acuan lama)</option>}
                {URUTAN[k.a].map((i) => <option key={i} value={i}>{T[k.a].f[i][0]}</option>)}
              </select>
            </label>
            {minggu && (
              <label className="mt-3 block text-sm font-medium">Umur per minggu
                <select className="kotak" value={k.minggu ?? 0} onChange={(e) => pilihMinggu(+e.target.value)}>
                  <option value={0}>Rata-rata semua minggu ({ringkas(fase[2])} gram)</option>
                  {minggu.map(([m, g]) => <option key={m} value={m}>{namaMinggu(m)} ({g} gram)</option>)}
                </select>
              </label>
            )}
            {gramMinggu !== undefined && k.minggu && (
              <p className="mt-1 text-sm">
                {k.minggu === MINGGU_AKHIR ? `Umur ${k.minggu * 7 - 6} hari ke atas.` : `Umur ${k.minggu * 7 - 6}–${k.minggu * 7} hari.`} Yang berubah tiap minggu adalah jumlah makan. Target nutrisi sama selama fase ini.
              </p>
            )}
            <div className="mt-3 grid grid-cols-2 items-end gap-2.5">
              <Angka label="Jumlah ternak (ekor)" ribuan nilai={k.ekor} onUbah={(ekor) => ubah((x) => ({ ...x, ekor }))} />
              <Angka label="Makan (gram/ekor/hari)" ribuan nilai={k.gram} onUbah={(gram) => ubah((x) => ({ ...x, gram }))} />
              {!manual && <Angka className="col-span-2" label="Sekali campur (kg)" ribuan nilai={k.batch} onUbah={(batch) => ubah((x) => ({ ...x, batch }))} />}
            </div>
            {minggu && k.gram === (gramMinggu ?? fase[2]) && <p className="mt-1 text-sm">Jumlah makan: {sumberMakan(k.f, k.minggu)}</p>}
            {!minggu && k.gram === fase[2] && <p className="mt-1 text-sm">Jumlah makan bawaan adalah acuan umum. <TandaRagu /></p>}
          </div>
          {!h.galat && <div className="panel"><Komposisi hasil={h} /></div>}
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
        {nolHarga.length > 0 && <p className="awas">Harga belum diisi: {nolHarga.map((b) => b.n).join(', ')}. Biaya belum benar.</p>}
      </div>

      <section className="lebar grid gap-4 py-4 dua:grid-cols-2 dua:items-start dua:gap-5">
        <div className="panel">
          <h2>Takaran campuran</h2>
          <div className="pilihan my-3 grid-cols-2" role="group" aria-label="Cara menghitung">
            <button className="tombol px-2" aria-pressed={!manual} onClick={() => manual && ubah((x) => ({ ...x, mode: 'auto' }))}>Otomatis termurah</button>
            <button className="tombol px-2" aria-pressed={manual} onClick={() => !manual && keManual()}>Atur sendiri</button>
          </div>
          <p className="text-sm text-soft">{manual ? `Ketik kg setiap bahan. Total sekarang ${nf(h.total, 2)} kg.` : `Dihitung ulang setiap kali harga, bahan, atau target berubah. Total ${nf(h.total)} kg.`}</p>
          {(manual || !h.galat) && (
            <table className="mt-2 w-full tabular-nums [&_td]:border-b [&_td]:border-line [&_td]:py-2.5 [&_td]:pl-2 [&_td]:text-right [&_td:first-child]:pl-0 [&_td:first-child]:text-left [&_th]:border-b [&_th]:border-line [&_th]:py-2 [&_th]:text-right [&_th]:text-sm [&_th]:font-medium [&_th]:text-soft [&_th:first-child]:text-left [&_tfoot_td]:border-0">
              <thead><tr><th>Bahan</th><th>{manual ? 'Kg' : 'Berat'}</th><th>Rupiah</th></tr></thead>
              <tbody>
                {h.on.map((b, i) => (manual || h.pct[i] > 0.0004) && (
                  <tr key={b.id}>
                    <td className="[overflow-wrap:anywhere]">
                      <div className="flex gap-2.5">
                        <i className="mt-1.5 size-3 shrink-0 rounded-full" style={{ background: b.c }} />
                        <div className="min-w-0"><span className="font-medium">{b.n}</span><div className="text-sm text-soft">{nf(h.pct[i], 2)}%{b.contoh && <> <TandaContoh /></>}</div></div>
                      </div>
                    </td>
                    <td className={manual ? 'w-28' : 'whitespace-nowrap font-medium'}>
                      {manual ? <Angka tampilLabel={false} label={`Kg ${b.n}`} ribuan nilai={k.kg[b.id] || 0} onUbah={(x) => ubah((y) => ({ ...y, kg: { ...y.kg, [b.id]: x } }))} /> : berat((h.pct[i] * h.total) / 100)}
                    </td>
                    <td>{nf((h.pct[i] / 100) * h.total * b.rp)}</td>
                  </tr>
                ))}
              </tbody>
              {!h.galat && <tfoot><tr className="font-bold"><td>Total <span className="text-sm font-normal text-soft"><span data-testid="total-persen">{nf(h.pct.reduce((a, b) => a + b, 0), 2)}</span>%</span></td><td className="whitespace-nowrap">{nf(h.total, 2)}{manual ? '' : ' kg'}</td><td>{nf(h.total * h.rp)}</td></tr></tfoot>}
            </table>
          )}
          <div className="mt-4 grid grid-cols-2 gap-2">
            {formula && meja.kotor && <button className="tombol utama col-span-2" onClick={() => void simpanPerubahan()}>Simpan perubahan</button>}
            <button className={`tombol col-span-2 ${formula ? '' : 'utama'}`} onClick={() => setDialog('simpan')}>{formula ? 'Simpan sebagai baru' : 'Simpan formula'}</button>
            <button className="tombol px-2" disabled={!!h.galat} onClick={() => bagikanTeks(teksFormula(k, h, formula?.nama))}>Salin untuk WhatsApp</button>
            <button className="tombol px-2" disabled={!!h.galat} onClick={() => cetak(<LembarFormula kerja={k} hasil={h} nama={formula?.nama} />, formula?.nama ?? judul(k))}>Cetak atau PDF</button>
            {(formula || meja.kotor) && <button className="tombol col-span-2" onClick={() => setDialog('baru')}>Mulai formula baru</button>}
          </div>
        </div>
        <div className="panel">
          <h2>Nutrisi dibanding target</h2>
          <p className="text-sm text-soft">Garis tegak adalah batas minimum. Untuk serat, garis adalah batas maksimum.</p>
          {!h.galat && <Nutrisi hasil={h} />}
          <details className="mt-3">
            <summary className="font-bold">Ubah target nutrisi</summary>
            <div className="grid grid-cols-2 items-end gap-2.5">
              {k.t.map((v, i) => <Angka key={i} label={LABEL_TARGET[i]} ribuan={i === 1} nilai={v} onUbah={(y) => ubah((x) => ({ ...x, t: x.t.map((z, j) => (j === i ? y : z)) }))} />)}
            </div>
            {k.t[3] > k.t[4] && <p className="awas mt-2">Kalsium minimum lebih besar dari maksimum.</p>}
            <button className="tombol mt-3" onClick={() => ubah((x) => ({ ...x, t: [...fase[1]] }))}>Kembalikan target</button>
          </details>
          <p className="mt-3 text-sm text-soft">Sumber target: {fase[4]}{lama ? ' (acuan lama)' : ''}{k.t.some((v, i) => v !== fase[1][i]) ? ` Diubah sendiri: ${LABEL_TARGET.filter((_, i) => k.t[i] !== fase[1][i]).map((l, _, s) => (s.length ? l.replace(/ \(.*/, '').toLowerCase() : '')).join(', ')} (semula ${k.t.flatMap((v, i) => (v !== fase[1][i] ? [ringkas(fase[1][i])] : [])).join('; ')}).` : ''}</p>
          <a href="#/panduan" className="tautan">Cara mencampur dan keamanan bahan</a>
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
