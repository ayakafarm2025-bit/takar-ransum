interface AcaraPasang extends Event { prompt: () => Promise<unknown> }
type Status = 'belum' | 'siap' | 'terpasang'

let acara: AcaraPasang | null = null
let status: Status = matchMedia('(display-mode: standalone)').matches ? 'terpasang' : 'belum'
const pendengar = new Set<() => void>()
const ganti = (s: Status) => { status = s; pendengar.forEach((f) => f()) }

addEventListener('beforeinstallprompt', (e) => { e.preventDefault(); acara = e as AcaraPasang; ganti('siap') })
addEventListener('appinstalled', () => { acara = null; ganti('terpasang') })

/** Ajakan memasang dari Chrome disimpan sampai pengguna menekan tombolnya. */
export const pasangAplikasi = {
  langganan: (f: () => void) => { pendengar.add(f); return () => { pendengar.delete(f) } },
  baca: () => status,
  minta: async () => { const a = acara; acara = null; if (a) { ganti('belum'); await a.prompt() } },
}
