import { MINGGU, type JenisTernak } from '../mesin/data'

/** Jumlah makan per minggu umur untuk semua fase. Minggu atau fase yang dipilih berwarna penuh. */
export function GrafikMakan({ a, f, minggu }: { a: JenisTernak; f: number; minggu?: number }) {
  const isi = (MINGGU[a] ?? []).flatMap((x, fase) => x.map(([m, g]) => ({ m, g, aktif: minggu ? m === minggu : fase === f })))
  const puncak = Math.max(...isi.map((x) => x.g))
  const atas = Math.ceil(puncak / 25) * 25
  const dipilih = isi.find((x) => x.aktif && minggu)
  return (
    <div role="img" className="mt-5 flex min-h-[190px] flex-1 flex-col"
      aria-label={`Jumlah makan naik dari ${isi[0].g} gram pada minggu ke-${isi[0].m} sampai ${puncak} gram mulai minggu ke-${isi.at(-1)!.m}.${dipilih ? ` Minggu ke-${dipilih.m}: ${dipilih.g} gram.` : ''}`}>
      <div className="relative ml-8 flex flex-1 items-end gap-[3px] border-b border-line sm:gap-[5px]">
        {[1, 2, 3, 4].map((i) => <span key={i} className="absolute inset-x-0 border-t border-line" style={{ bottom: `${i * 25}%` }}><i className="absolute -top-2.5 -left-8 text-xs not-italic text-soft">{(atas * i) / 4}</i></span>)}
        {isi.map((x) => (
          <span key={x.m} className={`relative flex-1 rounded-t-[5px] ${x.aktif ? 'bg-utama' : 'bg-batang'}`} style={{ height: `${(x.g / atas) * 100}%` }}>
            {x === dipilih && <b className={`absolute bottom-full rounded bg-field px-1 text-[13px] whitespace-nowrap ${x.m > isi.length / 2 ? 'right-0' : 'left-0'}`}>{x.g} gram</b>}
          </span>
        ))}
      </div>
      <div className="ml-8 flex gap-[3px] pt-1 text-xs text-soft sm:gap-[5px]">
        {isi.map(({ m }) => <span key={m} className="flex w-0 flex-1 justify-center">{(m === 1 || m % 5 === 0) && m}</span>)}
      </div>
    </div>
  )
}
