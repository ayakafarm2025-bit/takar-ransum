import { nf } from '../lib/format'
import { NN } from '../mesin/data'
import type { Hasil, NilaiNutrisi } from '../mesin/hitung'
import { desimal, letakNilai, teksSelisih } from '../mesin/ringkas'
import { TandaRagu } from './Dasar'

export const teksTarget = (n: NilaiNutrisi) => {
  const d = desimal(n.k)
  return n.lo ? nf(n.lo, d) + (n.hi ? '–' + nf(n.hi, d) : ' atau lebih') : n.hi ? 'maks ' + nf(n.hi, d) : 'tidak diatur'
}
/** Tambah satu angka di belakang koma bila pembulatan membuat nilai yang kurang tampak sama dengan targetnya. */
export const teksNilai = (n: NilaiNutrisi) => {
  const d = desimal(n.k)
  const batas = n.ket === 'kurang' ? n.lo : n.hi
  return nf(n.nilai, n.ket !== 'cukup' && nf(n.nilai, d) === nf(batas, d) ? d + 1 : d)
}

/** Tanda centang, panah turun (kurang), atau panah naik (berlebih) */
const Ikon = ({ ket, className }: { ket: NilaiNutrisi['ket']; className: string }) => (
  <svg viewBox="0 0 24 24" fill="none" aria-hidden="true" className={`shrink-0 ${className}`}>
    <circle cx="12" cy="12" r="10" className={ket === 'cukup' ? 'fill-ok' : 'fill-red'} />
    <path d={ket === 'cukup' ? 'M7.5 12.5l3 3 6-6.5' : ket === 'kurang' ? 'M12 7v10M7.8 13l4.2 4.2 4.2-4.2' : 'M12 17V7M7.8 11L12 6.8l4.2 4.2'} className="stroke-field" strokeWidth="2.3" strokeLinecap="round" strokeLinejoin="round" />
  </svg>
)

/** Garis dengan daerah aman berwarna hijau. Titiknya adalah isi campuran. */
const Garis = ({ n }: { n: NilaiNutrisi }) => (
  <div aria-hidden="true" className="relative my-2.5 h-1.5 rounded-full bg-line">
    {(!!n.lo || !!n.hi) && (
      <>
        <i className="absolute inset-y-0 rounded-full bg-ok-muda" style={{ left: n.lo ? '30%' : 0, right: n.hi ? '30%' : 0 }} />
        {!!n.lo && <i className="absolute -inset-y-[3px] left-[30%] w-px bg-soft" />}
        {!!n.hi && <i className="absolute -inset-y-[3px] left-[70%] w-px bg-soft" />}
        <i className={`absolute top-1/2 -mt-[7px] -ml-[7px] size-3.5 rounded-full border-2 border-field transition-[left] duration-300 ${n.ok ? 'bg-ok' : 'bg-red'}`} style={{ left: letakNilai(n) + '%' }} />
      </>
    )}
  </div>
)

const KET = { cukup: 'Cukup', kurang: 'Kurang', berlebih: 'Berlebih' }
const KOTAK = 'min-w-0 rounded-2xl border px-3 py-3 min-[1100px]:px-3.5'
const NAMA = 'text-sm leading-tight font-medium text-soft'
const NILAI = 'mt-1.5 text-2xl leading-tight font-bold tracking-tight'

/** Satu kotak untuk setiap nutrisi, ditutup satu kotak ringkasan. Pada kotak sempit, tanda status pindah ke samping statusnya. */
export function Nutrisi({ hasil }: { hasil: Hasil }) {
  const semua = hasil.nutrisi
  const gagal = semua.filter((n) => !n.ok)
  return (
    <ul className="mt-3.5 grid grid-cols-2 gap-2.5 dua:grid-cols-4">
      {semua.map((n) => (
        <li key={n.k} className={`${KOTAK} ${n.ok ? 'border-line bg-isian' : 'border-red bg-red-muda'}`}>
          <div className={`${NAMA} flex justify-between gap-2`}><span>{NN[n.k][0]}</span><Ikon ket={n.ket} className="-mt-px hidden size-[18px] min-[1100px]:block" /></div>
          <p className={NILAI}>{teksNilai(n)}<span className="text-sm font-medium tracking-normal text-soft">{n.k === 'em' && ' '}{NN[n.k][1]}</span></p>
          <Garis n={n} />
          <p className="flex flex-col gap-x-2 text-[13.5px] leading-snug min-[1100px]:flex-row min-[1100px]:flex-wrap min-[1100px]:justify-between">
            <span className="text-soft">{n.lo && !n.hi ? 'min ' + nf(n.lo, desimal(n.k)) : teksTarget(n)}</span>
            <b className="mt-0.5 flex gap-1 font-semibold min-[1100px]:mt-0"><Ikon ket={n.ket} className="mt-px size-4 min-[1100px]:hidden" />{KET[n.ket]} {teksSelisih(n)}</b>
          </p>
          {n.belumVerifikasi && <p className="mt-1.5 leading-none [&>span]:px-1.5 [&>span]:text-xs [&>span]:leading-5 [&>span]:whitespace-nowrap min-[1100px]:[&>span]:px-2 min-[1100px]:[&>span]:text-[13px]"><TandaRagu /></p>}
        </li>
      ))}
      <li className={`${KOTAK} border-line`} data-testid="ringkasan-nutrisi">
        <p className={NAMA}>Target terpenuhi</p>
        <p className={NILAI}>{semua.length - gagal.length} <span className="text-base font-semibold tracking-normal text-soft">dari {semua.length}</span></p>
        <div aria-hidden="true" className="my-2.5 flex gap-1">{semua.map((n) => <i key={n.k} className={`h-1.5 flex-1 rounded-full ${n.ok ? 'bg-ok' : 'bg-red'}`} />)}</div>
        <div className="text-[13.5px] leading-snug font-semibold">
          {!gagal.length && <p>Semua nutrisi cukup</p>}
          {(['kurang', 'berlebih'] as const).map((ket) => {
            const x = gagal.filter((n) => n.ket === ket)
            // Bila banyak, cukup jumlahnya. Namanya sudah terlihat pada kotak merah.
            return !!x.length && <p key={ket}>{gagal.length > 2 ? `${x.length} nutrisi ${ket}` : `${KET[ket]}: ${x.map((n) => NN[n.k][0].toLowerCase()).join(', ')}`}</p>
          })}
        </div>
      </li>
    </ul>
  )
}
