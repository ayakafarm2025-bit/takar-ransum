import type { JenisTernak } from './data'

/**
 * Contoh strain, rumpun, atau galur untuk setiap jenis unggas.
 * Hanya keterangan: tidak mengubah target nutrisi, karena belum ada angka bersumber untuk setiap strain.
 */
export interface Strain { n: string; ket?: string }
const DAGING = 'Umumnya dipelihara untuk daging. Jangan beri pakan fase Bertelur ke ayam pedaging.'
export const STRAIN: Record<JenisTernak, [string, Strain[]][]> = {
  petelur: [['Contoh strain', [{ n: 'Isa Brown' }, { n: 'Lohmann Brown' }, { n: 'Hy-Line Brown' }, { n: 'Hisex Brown' }, { n: 'Novogen Brown' }]]],
  kub: [
    ['Unggul hasil seleksi', [{ n: 'KUB' }, { n: 'KUB-2 Janaka' }, { n: 'KUB-2 Narayana' }, { n: 'SenSi-1 Agrinak', ket: 'Hasil seleksi ayam Sentul. ' + DAGING }]],
    ['Ayam lokal', [{ n: 'Kedu' }, { n: 'Cemani' }, { n: 'Pelung' }, { n: 'Sentul' }, { n: 'Nunukan' }, { n: 'Merawang' }, { n: 'Gaok' }]],
    ['Persilangan dan lainnya', [
      { n: 'Joper (Jawa Super)', ket: 'Persilangan pejantan ayam kampung dengan betina ayam ras petelur. ' + DAGING },
      { n: 'Arab' }, { n: 'Bangkok' },
    ]],
  ],
  itik: [['Contoh jenis', [{ n: 'Mojosari' }, { n: 'Alabio' }, { n: 'Tegal' }, { n: 'Magelang' }, { n: 'Cirebon' }, { n: 'Bali' }, { n: 'Cihateup' }, { n: 'Master (MA)', ket: 'Persilangan Mojosari jantan dengan Alabio betina.' }]]],
  bebek: [['Contoh jenis', [{ n: 'Peking' }, { n: 'PMp', ket: 'Persilangan Peking jantan dengan Mojosari Putih betina.' }, { n: 'Hibrida' }]]],
}
export const LABEL_STRAIN: Record<JenisTernak, string> = {
  petelur: 'Strain ayam petelur', kub: 'Jenis ayam kampung', itik: 'Jenis itik', bebek: 'Jenis bebek',
}
export const keteranganStrain = (a: JenisTernak, strain?: string) =>
  STRAIN[a].flatMap(([, x]) => x).find((x) => x.n === strain)?.ket

/** Asal angka target untuk strain yang dipilih. */
export function catatanTernak({ a, strain }: { a: JenisTernak; strain?: string }): string | null {
  const s = strain?.trim()
  if (a === 'kub') {
    if (s?.startsWith('KUB-2')) return 'Sebagian besar angka target berasal dari acuan ayam KUB-2.'
    return s ? `Belum ada angka khusus untuk ${s}. Target memakai acuan ayam KUB-2, jadi kebutuhannya bisa berbeda.`
      : 'Sebagian besar angka target berasal dari acuan ayam KUB-2 (ayam kampung unggul). Kebutuhan ayam kampung lain bisa berbeda.'
  }
  if (!s) return null
  if (a === 'petelur') return `Target memakai SNI, sama untuk semua strain. Ikuti panduan penyedia bibit ${s} bila angkanya berbeda.`
  if (a === 'itik') return `Belum ada angka khusus untuk ${s}. Target memakai SNI itik petelur, sama untuk semua jenis.`
  return `Belum ada angka khusus untuk ${s}. Target memakai SNI itik pedaging, sama untuk semua jenis.`
}
