import { berat, nf } from '../lib/format'
import type { Hasil } from '../mesin/hitung'

/** Lima bahan terbanyak untuk sekali campur. Sisanya digabung, karena rinciannya ada di Takaran campuran. */
export function Komposisi({ hasil: h }: { hasil: Hasil }) {
  const semua = h.on.map((b, i) => ({ id: b.id, n: b.n, c: b.c, p: h.pct[i] })).filter((x) => x.p > 0.0004).sort((a, b) => b.p - a.p)
  const lain = semua.length > 6 ? semua.splice(5) : []
  const jumlah = (x: typeof semua) => x.reduce((a, y) => a + y.p, 0)
  const isi = lain.length ? [...semua, { id: 'lain', n: `${lain.length} bahan lain`, c: 'var(--tepi)', p: jumlah(lain) }] : semua
  return (
    <table data-testid="komposisi" aria-label="Isi campuran" className="w-full text-[15px] tabular-nums [&_td]:border-b [&_td]:border-line [&_td]:py-1.5 md:[&_td]:py-1 [&_td]:pl-2 [&_td]:text-right [&_td:first-child]:pl-0 [&_td:first-child]:text-left [&_th]:pb-1 [&_th]:text-right [&_th]:text-sm [&_th]:font-medium [&_th]:text-soft [&_th:first-child]:text-left [&_tfoot_td]:border-0">
      <thead><tr><th>Bahan</th><th className="hidden sm:table-cell"><span className="sr-only">Perbandingan</span></th><th>Persen</th><th>Berat</th></tr></thead>
      <tbody>
        {isi.map((b) => (
          <tr key={b.id}>
            <td><span className="flex items-start gap-2.5"><i className="mt-1.5 size-3 shrink-0 rounded-full" style={{ background: b.c }} /><span className="min-w-0 leading-snug [overflow-wrap:anywhere]">{b.n}</span></span></td>
            <td aria-hidden="true" className="hidden w-[22%] sm:table-cell"><i className="block h-2.5 min-w-0.5 rounded-full" style={{ background: b.c, width: `${(b.p / isi[0].p) * 100}%` }} /></td>
            <td className="whitespace-nowrap font-semibold">{nf(b.p, 2)}%</td>
            <td className="whitespace-nowrap">{berat((b.p * h.total) / 100)}</td>
          </tr>
        ))}
      </tbody>
      <tfoot><tr className="font-bold"><td>Total</td><td className="hidden sm:table-cell" /><td className="whitespace-nowrap">{nf(jumlah(isi), 2)}%</td><td className="whitespace-nowrap">{nf((jumlah(isi) * h.total) / 100, 2)} kg</td></tr></tfoot>
    </table>
  )
}
