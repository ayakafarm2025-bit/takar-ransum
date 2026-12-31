import { berat, nf } from '../lib/format'
import type { Hasil } from '../mesin/hitung'

/** Persentase dan berat setiap bahan untuk sekali campur, dari yang terbanyak. */
export function Komposisi({ hasil: h }: { hasil: Hasil }) {
  const isi = h.on.map((b, i) => ({ b, p: h.pct[i] })).filter((x) => x.p > 0.0004).sort((a, b) => b.p - a.p)
  const kg = (p: number) => (p * h.total) / 100
  return (
    <table data-testid="komposisi" aria-label="Isi campuran" className="w-full tabular-nums [&_td]:border-b [&_td]:border-line [&_td]:py-1.5 [&_td]:pl-2 [&_td]:text-right [&_td:first-child]:pl-0 [&_td:first-child]:text-left [&_th]:pb-1 [&_th]:text-right [&_th]:text-sm [&_th]:font-medium [&_th]:text-soft [&_th:first-child]:text-left [&_tfoot_td]:border-0">
      <thead><tr><th>Bahan</th><th className="hidden sm:table-cell"><span className="sr-only">Perbandingan</span></th><th>Persen</th><th>Berat</th></tr></thead>
      <tbody>
        {isi.map(({ b, p }) => (
          <tr key={b.id}>
            <td><span className="flex items-start gap-2.5"><i className="mt-1.5 size-3 shrink-0 rounded-full" style={{ background: b.c }} /><span className="min-w-0 leading-snug [overflow-wrap:anywhere]">{b.n}</span></span></td>
            <td aria-hidden="true" className="hidden w-[30%] sm:table-cell"><i className="block h-2.5 min-w-0.5 rounded-full" style={{ background: b.c, width: `${(p / isi[0].p) * 100}%` }} /></td>
            <td className="whitespace-nowrap font-semibold">{nf(p, 2)}%</td>
            <td className="whitespace-nowrap">{berat(kg(p))}</td>
          </tr>
        ))}
      </tbody>
      <tfoot><tr className="font-bold"><td>Total</td><td className="hidden sm:table-cell" /><td className="whitespace-nowrap">{nf(isi.reduce((a, x) => a + x.p, 0), 2)}%</td><td className="whitespace-nowrap">{nf(isi.reduce((a, x) => a + kg(x.p), 0), 2)} kg</td></tr></tfoot>
    </table>
  )
}
