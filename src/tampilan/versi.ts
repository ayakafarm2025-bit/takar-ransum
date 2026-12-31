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
