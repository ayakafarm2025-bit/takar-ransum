import { nf } from '../lib/format'
import { NN } from '../mesin/data'
import type { Hasil, NilaiNutrisi } from '../mesin/hitung'
import { desimal } from '../mesin/ringkas'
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

export function Nutrisi({ hasil }: { hasil: Hasil }) {
  return (
    <ul className="dua:grid dua:grid-cols-2 dua:gap-x-10">
      {hasil.nutrisi.map((n) => {
        const acuan = n.lo || n.hi
        return (
          <li key={n.k} className="border-b border-line py-2.5">
            <div className="flex items-start justify-between gap-3">
              <span className="min-w-0"><span className="font-medium">{NN[n.k][0]}</span><br /><span className="text-sm text-soft">Target {teksTarget(n)} {n.belumVerifikasi && <TandaRagu />}</span></span>
              <span className="shrink-0 text-right tabular-nums"><span className={n.ok ? '' : 'text-red'}><b>{teksNilai(n)}</b>{n.k === 'em' ? ' ' : ''}{NN[n.k][1]}</span><br /><span className={`text-sm font-medium ${n.ok ? 'text-ok' : 'text-red'}`}>{n.ket}</span></span>
            </div>
            <div className="relative mt-2 mb-1.5 h-1.5 rounded-full bg-line">
              <i className={`block h-full rounded-full ${n.ok ? 'bg-ok' : 'bg-red'}`} style={{ width: `${acuan ? Math.min(100, (n.nilai / acuan) * 66) : 0}%` }} />
              {!!acuan && <i className="absolute -inset-y-1 left-[66%] w-0.5 bg-ink" />}
            </div>
          </li>
        )
      })}
    </ul>
  )
}
