/** Angka format Indonesia, misalnya 6.312 atau 16,5. */
export const nf = (x: number, d = 0) =>
  (Number.isFinite(x) ? x : 0).toLocaleString('id-ID', { minimumFractionDigits: d, maximumFractionDigits: d })
export const rupiah = (x: number) => 'Rp' + nf(x)
/** Desimal seperlunya, paling banyak 3 angka. */
export const ringkas = (x: number) => x.toLocaleString('id-ID', { maximumFractionDigits: 3 })
/** Bobot yang mudah ditimbang: di bawah 1 kg ditulis dalam gram. */
export const berat = (kg: number) => {
  const g = kg * 1000
  if (Math.round(g) >= 1000) return nf(kg, 2) + ' kg'
  return (g < 10 ? g.toLocaleString('id-ID', { maximumFractionDigits: 1 }) : nf(g)) + ' gram'
}

/**
 * Baca isian dengan koma atau titik desimal. null bila bukan angka.
 * `ribuan`: isian bernilai besar (rupiah, ekor, gram, kg, energi), sehingga "6.312" dibaca 6312.
 * Pada isian persen, "16.5" dan "16,5" sama-sama 16,5.
 */
export function bacaAngka(teks: string, ribuan = false): number | null {
  let s = teks.replace(/[\s\u00a0]|^rp\.?/gi, '')
  if (s === '') return 0
  if (s.includes(',') && s.includes('.')) {
    // Pemisah terakhir adalah desimal, yang lain pemisah ribuan
    s = s.lastIndexOf(',') > s.lastIndexOf('.') ? s.replace(/\./g, '').replace(',', '.') : s.replace(/,/g, '')
  } else if (ribuan && /^[1-9]\d{0,2}(\.\d{3})+$/.test(s)) s = s.replace(/\./g, '')
  else s = s.replace(',', '.')
  if (!/^(\d+\.?\d*|\.\d+)$/.test(s)) return null
  const x = Number(s)
  return Number.isFinite(x) ? x : null
}
/** Isi kotak saat tidak sedang diketik. Selalu bisa dibaca kembali oleh bacaAngka. */
export const tulisAngka = (x: number, ribuan = false) =>
  x.toLocaleString('id-ID', { maximumFractionDigits: 3, useGrouping: ribuan })

const dua = (x: number) => String(x).padStart(2, '0')
/** Tanggal setempat, bentuk 2026-12-28 */
export const hariIni = (d = new Date()) => `${d.getFullYear()}-${dua(d.getMonth() + 1)}-${dua(d.getDate())}`
export const tanggal = (iso: string) =>
  new Date(iso.length === 10 ? iso + 'T00:00:00' : iso).toLocaleDateString('id-ID', { day: 'numeric', month: 'short', year: 'numeric' })
