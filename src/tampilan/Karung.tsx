import { nf } from '../lib/format'
import type { Hasil } from '../mesin/hitung'

/** Gambar karung berlapis dari versi 1. */
export function Karung({ hasil }: { hasil: Hasil }) {
  const semua = hasil.on
    .map((b, i) => ({ n: b.n.split(' (')[0].split(' / ')[0], p: hasil.pct[i], c: b.c }))
    .filter((x) => x.p > 0.004).sort((a, b) => b.p - a.p)
  const it = semua.slice(0, 6)
  const sisa = semua.slice(6)
  if (sisa.length) it.push({ n: 'Bahan kecil', p: sisa.reduce((a, b) => a + b.p, 0), c: '#c3210f' })
  const L = it.map((x, i) => {
    const d = (x.p / 100) * 258
    const y = 322 - it.slice(0, i + 1).reduce((a, b) => a + (b.p / 100) * 258, 0)
    return { x, d, y, w: i % 2 ? 5 : -5, tengah: y + d / 2, t: 0 }
  })
  let batas = 350
  for (const l of L) { l.t = Math.min(l.tengah, batas - 36); batas = l.t }
  let atas = 16
  for (const l of [...L].reverse()) { if (l.t < atas) l.t = atas; atas = l.t + 36 }
  return (
    <svg className="mx-auto block w-full max-w-[420px]" viewBox="0 0 380 350" role="img"
      aria-label={'Isi karung ransum: ' + it.map((x) => `${x.n} ${nf(x.p, 1)}%`).join(', ')}>
      <defs>
        <clipPath id="cp"><path d="M24 46 Q18 180 14 306 Q14 332 40 332 H168 Q194 332 194 306 Q190 180 184 46Z" /></clipPath>
        <linearGradient id="sh"><stop offset="0" stopColor="#fff" stopOpacity=".25" /><stop offset=".35" stopColor="#fff" stopOpacity="0" /><stop offset="1" stopColor="#000" stopOpacity=".3" /></linearGradient>
      </defs>
      <ellipse cx="108" cy="334" rx="106" ry="9" fill="#000" opacity=".2" />
      <g clipPath="url(#cp)">
        <rect width="210" height="350" fill="#efe3c4" />
        {L.map((l, i) => <path key={i} d={`M0 ${l.y} q52 ${l.w} 104 0 t104 0 V${l.y + l.d + 6} H0Z`} fill={l.x.c} />)}
        <rect width="210" height="350" fill="url(#sh)" />
      </g>
      <path d="M28 24 Q104 6 180 24 L184 50 Q104 66 24 50Z" fill="#efe3c4" className="stroke-ink" strokeWidth="1.8" />
      <path d="M36 41 Q104 55 172 41" fill="none" stroke="#a8761a" strokeWidth="3" strokeDasharray="7 5" />
      <path d="M24 50 Q18 180 14 306 Q14 332 40 332 H168 Q194 332 194 306 Q190 180 184 50" fill="none" className="stroke-ink" strokeWidth="1.8" />
      {L.map((l, i) => (
        <g key={i} className="fill-ink" fontSize="14">
          <path d={`M186 ${l.tengah} L212 ${l.t}`} className="stroke-ink" fill="none" />
          <text fontWeight="700" x="218" y={l.t - 1}>{nf(l.x.p, 1)}%</text>
          <text fontWeight="500" x="218" y={l.t + 14}>{l.x.n.length > 22 ? l.x.n.slice(0, 21) + '…' : l.x.n}</text>
        </g>
      ))}
    </svg>
  )
}
