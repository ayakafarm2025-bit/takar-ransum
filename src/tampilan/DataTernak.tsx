import type { ReactNode } from 'react'
import { nf, ringkas } from '../lib/format'
import { B0, FASE_AWAL, faseUntuk, namaMinggu, T, URUTAN, VERSI_ACUAN, type JenisTernak } from '../mesin/data'
import { keteranganStrain, LABEL_STRAIN, STRAIN } from '../mesin/strain'
import { Angka, Ikon, Petak, Utuh } from './Dasar'
import { useAplikasi } from './konteks'
import { Logo } from './Logo'

const PANAH = 'M6 9.5l6 6 6-6'
const GAMBAR = {
  ayam: 'M3.5 8.5c2.5 2.5 4.5 3 6.5 3 2.5 0 3.5-1.8 3.5-4.200a2.9 2.9 0 0 1 5.7-.6l2 1-1.9 1v2.800c0 4-2.8 6.8-6.8 6.8-5 0-8.5-3.8-9-9.800zM11 18.200V21M14.5 17.800V21M15.4 4.300l-.4-1.800M17.3 4l.5-1.7',
  mangkuk: 'M3.5 11.5h17a8.5 8.5 0 0 1-5 7.500h-7a8.5 8.5 0 0 1-5-7.500zM8 8c0-1.5 1.5-1.5 1.5-3M13 8c0-1.5 1.5-1.5 1.5-3',
  ember: 'M5 8h14l-1.2 12H6.200zM8 8V5.500h8V8M9 12.500h6', karung: 'M5 8h14l1.5 12h-17zM9 8a3 3 0 0 1 6 0',
}

/** Daftar pilihan bawaan perangkat. Tidak terlihat, menutupi tulisan yang mewakilinya. */
const Daftar = ({ label, nilai, onUbah, className = 'w-full', children }: { label: string; nilai: string | number; onUbah: (x: string) => void; className?: string; children: ReactNode }) => (
  <select aria-label={label} className={`absolute inset-y-0 right-0 h-full cursor-pointer opacity-0 ${className}`} value={nilai} onChange={(e) => onUbah(e.target.value)}>{children}</select>
)
/** Satu keterangan di kartu: nama kecil dan nilainya, ditekan untuk membuka daftar di dalamnya. */
const Butir = ({ nama, teks, className = '', children }: { nama: string; teks: string; className?: string; children: ReactNode }) => (
  <div className={`butir ${className}`}><small aria-hidden="true">{nama}</small><b aria-hidden="true" className="isi"><span><Utuh>{teks}</Utuh></span><Ikon d={PANAH} u={14} t={2.4} className="text-soft" /></b>{children}</div>
)

/** Panel pertama di dasbor: kartu gelap berisi jenis dan umur ternak, lalu angka yang bisa diubah. */
export function DataTernak({ minggu, lama }: { minggu?: [number, number][]; lama: boolean }) {
  const { kerja: k, hasil: h, ubah } = useAplikasi()
  const fase = faseUntuk(k)
  const baru = T[k.a].f[k.f]
  const ket = keteranganStrain(k.a, k.strain)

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

  return (
    <section className="panel grid overflow-hidden p-0! empat:grid-cols-[minmax(0,0.82fr)_minmax(0,1.18fr)]">
      <div className="malam relative overflow-hidden bg-kartu px-4 py-3.5 md:px-5">
        <Logo className="absolute -top-5 -right-5 h-36 w-31 text-merek opacity-[0.13]" />
        <div className="relative">
          <div className="relative w-fit min-w-44 rounded-lg focus-within:outline-3 focus-within:outline-ink">
            <h2 className="text-[13px] leading-5 font-medium text-soft">Data ternak</h2>
            <p aria-hidden="true" className="flex items-center gap-2 pr-2 text-[22px] leading-8 font-bold tracking-[-0.02em]">{T[k.a].n}<Ikon d={PANAH} u={17} t={2.4} className="text-aksen" /></p>
            <Daftar label="Jenis unggas" nilai={k.a} onUbah={(a) => pilihFase(a as JenisTernak, FASE_AWAL[a as JenisTernak])}>
              {(Object.keys(T) as JenisTernak[]).map((a) => <option key={a} value={a}>{T[a].n}</option>)}
            </Daftar>
          </div>
          <div aria-hidden="true" className="mt-2.5 mb-2 flex gap-1">{URUTAN[k.a].map((i) => <i key={i} className={`h-1 flex-1 rounded-full ${i === k.f ? 'bg-utama' : 'bg-[rgb(255_255_255/0.15)]'}`} />)}</div>
          <div className="flex flex-wrap justify-between gap-x-3">
            <Butir nama={LABEL_STRAIN[k.a].split(' ')[0]} teks={k.strainSendiri ? '' : k.strain || 'Belum dipilih'} className={k.strainSendiri ? 'w-full' : ''}>
              {k.strainSendiri && <input aria-label="Tulis nama jenisnya" placeholder="Tulis namanya" maxLength={40} value={k.strain ?? ''} onChange={(e) => { const strain = e.target.value; ubah((x) => ({ ...x, strain })) }} />}
              <Daftar label={LABEL_STRAIN[k.a]} className={k.strainSendiri ? 'w-12' : 'w-full'} nilai={k.strainSendiri ? '*' : k.strain ?? ''}
                onUbah={(s) => ubah((x) => ({ ...x, strain: s === '*' ? '' : s || undefined, strainSendiri: s === '*' || undefined }))}>
                <option value="">Belum dipilih atau campuran</option>
                {STRAIN[k.a].map(([kelompok, isi]) => (
                  <optgroup key={kelompok} label={kelompok}>{isi.map((s) => <option key={s.n} value={s.n}>{s.n}</option>)}</optgroup>
                ))}
                <option value="*">Lainnya, tulis sendiri</option>
              </Daftar>
            </Butir>
            <Butir nama="Fase umur" teks={minggu ? fase[0].split(', ')[0] : fase[0]}>
              <Daftar label="Fase umur" nilai={lama ? 'lama' : k.f} onUbah={(f) => pilihFase(k.a, +f)}>
                {lama && <option value="lama">{fase[0]} (acuan lama)</option>}
                {URUTAN[k.a].map((i) => <option key={i} value={i}>{T[k.a].f[i][0]}</option>)}
              </Daftar>
            </Butir>
            {minggu && (
              <Butir nama="Umur" teks={k.minggu ? namaMinggu(k.minggu).replace(/Minggu ke-(\d+)/, '$1 minggu') : fase[0].split(', ')[1]}>
                <Daftar label="Umur per minggu" nilai={k.minggu ?? 0} onUbah={(m) => pilihMinggu(+m)}>
                  <option value={0}>Semua minggu ({ringkas(baru[2])} gram)</option>
                  {minggu.map(([m, g]) => <option key={m} value={m}>{namaMinggu(m)} ({g} gram)</option>)}
                </Daftar>
              </Butir>
            )}
          </div>
        </div>
      </div>
      <div className="grid grid-cols-2 gap-px bg-line">
        <Angka petak={GAMBAR.ayam} label="Jumlah ternak (ekor)" ribuan nilai={k.ekor} onUbah={(ekor) => ubah((x) => ({ ...x, ekor }))} />
        <Angka petak={GAMBAR.mangkuk} label="Makan per ekor (gram/hari)" ribuan nilai={k.gram} onUbah={(gram) => ubah((x) => ({ ...x, gram }))} />
        {k.mode === 'manual'
          ? <div className="petak"><Petak gambar={GAMBAR.ember} nama="Sekali campur">{nf(h.total, 2)}<i>kg</i></Petak></div>
          : <Angka petak={GAMBAR.ember} label="Sekali campur (kg)" ribuan nilai={k.batch} onUbah={(batch) => ubah((x) => ({ ...x, batch }))} />}
        <div className="petak" data-testid="total-makan"><Petak gambar={GAMBAR.karung} nama="Total makan per hari"><span className="text-aksen">{nf(h.perHari, 1)}</span> <i>kg</i></Petak></div>
      </div>
      {ket && <p className="border-t border-line px-4 py-2.5 text-sm text-soft md:px-5 empat:col-span-2">{ket}</p>}
    </section>
  )
}
