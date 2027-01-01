import { MINGGU, T, type JenisTernak } from '../mesin/data'

/** Jumlah makan per minggu umur, dikelompokkan menurut fase. Minggu yang dipilih berwarna penuh. */
export function GrafikMakan({ a, f, minggu }: { a: JenisTernak; f: number; minggu?: number }) {
  const fase = MINGGU[a] ?? []
  const isi = fase.flat()
  const puncak = Math.max(...isi.map(([, g]) => g))
  const atas = Math.ceil(puncak / 30) * 30 // tiga garis bantu dengan angka bulat
  const dipilih = isi.find(([m]) => m === minggu)
  return (
    <div role="img" className="mt-7 flex min-h-[210px] flex-1 flex-col"
      aria-label={`Jumlah makan naik dari ${isi[0][1]} gram pada minggu ke-${isi[0][0]} sampai ${puncak} gram mulai minggu ke-${isi.find(([, g]) => g === puncak)![0]}.${dipilih ? ` Minggu ke-${dipilih[0]}: ${dipilih[1]} gram.` : ''}`}>
      <div className="relative ml-8 flex flex-1 gap-1.5 border-b border-line sm:gap-2.5">
        {[1, 2, 3].map((i) => <span key={i} className="absolute inset-x-0 border-t border-line" style={{ bottom: `${(i * 100) / 3}%` }}><i className="absolute -top-2.5 -left-8 text-xs text-soft not-italic tabular-nums">{(atas * i) / 3}</i></span>)}
        {fase.map((x, i) => (
          <div key={i} className="relative flex" style={{ flex: x.length }}>
            {x.map(([m, g]) => (
              <span key={m} className="relative flex flex-1 items-end justify-center">
                <i className={`w-[68%] max-w-6 rounded-t ${(minggu ? m === minggu : i === f) ? 'bg-utama' : i === f ? 'bg-batang-kuat' : 'bg-batang'}`} style={{ height: `${(g / atas) * 100}%` }} />
                {m === minggu && <b className={`absolute z-10 rounded bg-field px-1 text-[13px] whitespace-nowrap ${m > 20 ? 'right-0' : ''}`} style={{ bottom: `${(g / atas) * 100}%` }}>{g} gram</b>}
              </span>
            ))}
          </div>
        ))}
      </div>
      <div className="ml-8 flex gap-1.5 pt-1.5 text-[11px] text-soft sm:gap-2.5 sm:text-xs">
        {fase.map((x, i) => (
          <div key={i} className="min-w-0" style={{ flex: x.length }}>
            <div className="flex tabular-nums">{x.map(([m]) => <span key={m} className="flex w-0 flex-1 justify-center">{(m === 1 || m % 5 === 0) && m}</span>)}</div>
            <div className={`mt-1.5 flex justify-center border-t-2 pt-1 font-medium whitespace-nowrap ${i === f ? 'border-utama text-ink' : 'border-line'}`}>{T[a].f[i][0].split(',')[0]}</div>
          </div>
        ))}
      </div>
    </div>
  )
}
