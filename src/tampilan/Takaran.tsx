import { berat, nf, ringkas } from '../lib/format'
import type { Hasil, Kerja } from '../mesin/hitung'
import { Angka, Ikon } from './Dasar'

const AWAS = 'M12 4L21.5 20h-19zM12 10.5v4M12 17.2v.1'
const Contoh = ({ jarak = 'mr-1.5' }) => <><i className={`inline-block size-1.5 rounded-full bg-aksen align-middle ${jarak}`} /><span className="sr-only"> harga contoh </span></>

/** Pembagian campuran, lalu takaran, batas, dan biaya setiap bahan. */
export function Takaran({ kerja: k, hasil: h, contoh, onKg }: { kerja: Kerja; hasil: Hasil; contoh: boolean; onKg: (id: string, kg: number) => void }) {
  const manual = k.mode === 'manual'
  const isi = h.on.map((b, i) => ({ b, p: h.pct[i] }))
  const Batas = ({ b, p }: (typeof isi)[number]) => p > b.max + 0.005 || p < b.min - 0.005
    ? <span className="inline-flex items-center gap-1 rounded-full bg-red-muda px-2 py-0.5 text-[13px] font-semibold whitespace-nowrap text-red"><Ikon d={AWAS} u={13} t={2.4} />{p > b.max ? `di atas ${ringkas(b.max)}%` : `di bawah ${ringkas(b.min)}%`}</span>
    : <span className="hidden text-[13px] whitespace-nowrap text-soft md:inline">maks {ringkas(b.max)}%</span>
  return (
    <>
      {!h.galat && (
        <div aria-hidden="true" className="mt-4 flex h-2 gap-0.5 overflow-hidden rounded-full">
          {isi.filter((x) => x.p > 0.0004).sort((x, y) => y.p - x.p).map(({ b, p }) => <i key={b.id} className="min-w-0.5" style={{ width: `${p}%`, background: b.c }} />)}
        </div>
      )}
      <table className="mt-3 w-full text-[15px] tabular-nums [&_td]:border-b [&_td]:border-line [&_td]:py-2 [&_td]:pl-2 [&_td]:text-right md:[&_td]:pl-3 [&_td:first-child]:pl-0 [&_td:first-child]:text-left [&_th]:border-b [&_th]:border-line [&_th]:py-2 [&_th]:pl-2 [&_th]:text-right [&_th]:text-[13px] [&_th]:font-medium [&_th]:whitespace-nowrap [&_th]:text-soft md:[&_th]:pl-3 [&_th:first-child]:pl-0 [&_th:first-child]:text-left [&_tfoot_td]:border-0">
        <thead><tr><th>Bahan</th><th className="hidden md:table-cell">Batas</th><th className="hidden md:table-cell">Persen</th><th className={manual ? 'pr-3' : ''}>{manual ? 'Kg' : 'Berat'}</th><th className="hidden md:table-cell">Harga per kg</th><th>Biaya (Rp)</th></tr></thead>
        <tbody>
          {isi.map(({ b, p }) => (manual || p > 0.0004) && (
            <tr key={b.id} className={manual ? '' : 'h-12'}>
              <td className="[overflow-wrap:anywhere]">
                <div className="flex gap-2.5">
                  <i className="mt-1.5 size-2.5 shrink-0 rounded-[3px]" style={{ background: b.c }} />
                  <div className="min-w-0 leading-snug"><span className="font-medium">{b.n}</span><div className="text-sm text-soft md:hidden">{nf(p, 2)}%{b.contoh && <Contoh jarak="mx-1.5" />} <Batas b={b} p={p} /></div></div>
                </div>
              </td>
              <td className="hidden md:table-cell"><Batas b={b} p={p} /></td>
              <td className="hidden md:table-cell">{nf(p, 2)}%</td>
              <td className={manual ? 'w-26' : 'font-medium whitespace-nowrap'}>
                {manual ? <Angka className="[&>input]:min-h-11 [&>input]:font-semibold" tampilLabel={false} label={`Kg ${b.n}`} ribuan nilai={k.kg[b.id] || 0} onUbah={(x) => onKg(b.id, x)} /> : berat((p * h.total) / 100)}
              </td>
              <td className="hidden whitespace-nowrap md:table-cell">{b.contoh && <Contoh />}{nf(b.rp)}</td>
              <td>{nf((p / 100) * h.total * b.rp)}</td>
            </tr>
          ))}
        </tbody>
        {!h.galat && (
          <tfoot><tr className="font-bold">
            <td>Total <span className="text-sm font-normal text-soft md:hidden"><span data-testid="total-persen">{nf(h.pct.reduce((x, y) => x + y, 0), 2)}</span>%</span></td>
            <td className="hidden md:table-cell" /><td className="hidden md:table-cell">{nf(h.pct.reduce((x, y) => x + y, 0), 2)}%</td>
            <td className={`whitespace-nowrap ${manual ? 'pr-3' : ''}`}>{nf(h.total, 2)}{manual ? '' : ' kg'}</td><td className="hidden md:table-cell" /><td>{nf(h.total * h.rp)}</td>
          </tr></tfoot>
        )}
      </table>
      {contoh && <p className="flex items-center text-sm text-soft"><Contoh />Harga contoh.<a href="#/bahan" className="tautan ml-2">Isi harga Anda</a></p>}
    </>
  )
}
