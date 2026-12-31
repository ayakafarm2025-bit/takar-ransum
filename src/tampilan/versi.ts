/** Hasil memeriksa versi: ada yang baru, sudah terbaru, atau tidak bisa diperiksa. */
export type HasilPeriksa = 'baru' | 'terbaru' | 'gagal'

/** Tunggu versi yang sedang diunduh sampai siap dipasang. */
const tunggu = (sw: ServiceWorker) => new Promise<boolean>((selesai) => {
  const lihat = () => {
    if (sw.state === 'installing') return
    sw.removeEventListener('statechange', lihat)
    selesai(sw.state !== 'redundant')
  }
  sw.addEventListener('statechange', lihat)
  lihat()
})

export async function periksaVersi(r: ServiceWorkerRegistration | undefined): Promise<HasilPeriksa> {
  try {
    if (!r) return 'gagal'
    await r.update()
    if (r.installing && !(await tunggu(r.installing))) return 'gagal'
    return r.waiting ? 'baru' : 'terbaru'
  } catch { return 'gagal' }
}

/**
 * Peramban hanya memeriksa versi baru saat halaman dimuat. Aplikasi yang dibiarkan terbuka lalu dibuka kembali
 * tidak dimuat ulang, jadi periksa juga saat tampil lagi, saat internet kembali, dan setiap jam.
 */
export function pantauVersi(r: ServiceWorkerRegistration) {
  const periksa = () => { if (document.visibilityState === 'visible' && navigator.onLine) void periksaVersi(r) }
  document.addEventListener('visibilitychange', periksa)
  addEventListener('online', periksa)
  const jam = setInterval(periksa, 3_600_000)
  return () => {
    document.removeEventListener('visibilitychange', periksa)
    removeEventListener('online', periksa)
    clearInterval(jam)
  }
}

const DIAM = 5 * 60_000
/** Kapan layar terakhir disentuh atau diketik. Null berarti belum sama sekali sejak halaman dimuat. */
let sentuhan: number | null = null
for (const e of ['pointerdown', 'keydown', 'input']) addEventListener(e, () => { sentuhan = Date.now() }, { capture: true, passive: true })

/**
 * Aman dimuat ulang tanpa mengganggu: tidak ada dialog terbuka, dan aplikasi baru saja dibuka atau sudah lama tidak disentuh.
 * Isi halaman Hitung tersimpan di setiap ketikan. Halaman lain bisa punya isian sementara, jadi di sana `adaIsian` menahannya.
 */
export function amanDiperbarui(adaIsian: boolean): boolean {
  if (document.querySelector('dialog[open]')) return false
  return sentuhan === null || (!adaIsian && Date.now() - sentuhan > DIAM)
}

/** Pasang versi baru begitu aman. */
export function pasangSaatAman(adaIsian: boolean, pasang: () => void) {
  const coba = () => { if (amanDiperbarui(adaIsian)) pasang() }
  coba()
  document.addEventListener('visibilitychange', coba)
  const jam = setInterval(coba, 30_000)
  return () => { document.removeEventListener('visibilitychange', coba); clearInterval(jam) }
}
